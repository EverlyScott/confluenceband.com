"use client";

import db, { type Collections } from "@/lib/db";
import pocketbaseErrorMessage from "@/lib/pocketbaseError";
import type { RecordModel } from "pocketbase";
import {
  Alert,
  Autocomplete,
  Button,
  Checkbox,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  FormControlLabel,
  IconButton,
  MenuItem,
  Snackbar,
  Stack,
  TextField,
  Tooltip,
  Typography,
} from "@mui/material";
import {
  DataGrid,
  type GridColDef,
  type GridEventListener,
} from "@mui/x-data-grid";
import Add from "@mui/icons-material/Add";
import Delete from "@mui/icons-material/Delete";
import EditOutlined from "@mui/icons-material/EditOutlined";
import OpenInNew from "@mui/icons-material/OpenInNew";
import Refresh from "@mui/icons-material/Refresh";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";

export type ManagedField = {
  name: string;
  label: string;
  type:
    | "text"
    | "url"
    | "multiline"
    | "number"
    | "boolean"
    | "date"
    | "json"
    | "select"
    | "relation"
    | "artists"
    | "file";
  required?: boolean;
  multiple?: boolean;
  options?: { value: string | number; label: string }[];
  collection?: keyof Collections;
  optionLabel?: string;
  table?: boolean;
  readOnlyOnEdit?: boolean;
  validate?: (value: unknown) => string | undefined;
};

type CollectionManagerProps = {
  title: string;
  collection: keyof Collections;
  fields: ManagedField[];
  sort?: string;
  filter?: string;
  onOpen?: (record: RecordModel) => void;
  singular?: string;
  allowDelete?: boolean;
  defaultValues?: Record<string, unknown>;
  autoFillFields?: Record<string, (values: Record<string, unknown>) => string>;
  createRecordId?: (
    values: Record<string, unknown>,
  ) => string | Promise<string>;
};

type RelatedOptions = Record<string, RecordModel[]>;
type InstrumentArtists = { instrument: string; artists: string[] };

const instrumentArtistRows = (value: unknown): InstrumentArtists[] => {
  if (Array.isArray(value)) {
    return value.flatMap((row): InstrumentArtists[] => {
      if (!row || typeof row !== "object" || Array.isArray(row)) return [];
      const instrument =
        "instrument" in row && typeof row.instrument === "string"
          ? row.instrument
          : "";
      const artists =
        "artists" in row && Array.isArray(row.artists)
          ? row.artists.filter(
              (artist: unknown): artist is string => typeof artist === "string",
            )
          : [];
      return [{ instrument, artists }];
    });
  }
  if (!value || typeof value !== "object") return [];

  return Object.entries(value).map(([instrument, artists]) => ({
    instrument,
    artists: Array.isArray(artists)
      ? artists.filter((artist): artist is string => typeof artist === "string")
      : [],
  }));
};

const fieldValue = (value: unknown): string => {
  if (value === null || value === undefined) return "";
  if (typeof value === "string") return value;
  if (typeof value === "number" || typeof value === "boolean")
    return String(value);
  return JSON.stringify(value);
};

const inputDate = (value: unknown): string => {
  if (typeof value !== "string" || !value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  const local = new Date(date.getTime() - date.getTimezoneOffset() * 60_000);
  return local.toISOString().slice(0, 16);
};

const CollectionManager: React.FC<CollectionManagerProps> = ({
  title,
  collection,
  fields,
  sort,
  filter,
  onOpen,
  singular,
  allowDelete = true,
  defaultValues,
  autoFillFields,
  createRecordId,
}) => {
  const [records, setRecords] = useState<RecordModel[]>([]);
  const [relatedOptions, setRelatedOptions] = useState<RelatedOptions>({});
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string>();
  const [search, setSearch] = useState("");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [selectedRecord, setSelectedRecord] = useState<RecordModel>();
  const [values, setValues] = useState<Record<string, unknown>>({});
  const [files, setFiles] = useState<Record<string, File>>({});
  const [removedFiles, setRemovedFiles] = useState<Record<string, boolean>>({});
  const manuallyEditedFields = useRef(new Set<string>());
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<{
    message: string;
    severity: "success" | "error";
  }>();
  const itemLabel = singular ?? title.replace(/s$/, "");

  const loadRecords = useCallback(async () => {
    setLoading(true);
    setLoadError(undefined);
    try {
      const nextRecords = await db
        .collection(collection)
        .getFullList({ sort, filter });
      setRecords(nextRecords);
    } catch (error) {
      setLoadError(
        pocketbaseErrorMessage(error, `Could not load ${title.toLowerCase()}.`),
      );
    } finally {
      setLoading(false);
    }
  }, [collection, filter, sort, title]);

  useEffect(() => {
    void loadRecords();
  }, [loadRecords]);

  const relationCollections = useMemo(
    () =>
      Array.from(
        new Set(
          fields
            .map((field) => field.collection)
            .filter((name): name is keyof Collections => name !== undefined),
        ),
      ),
    [fields],
  );

  useEffect(() => {
    let active = true;
    void Promise.all(
      relationCollections.map(
        async (name) =>
          [name, await db.collection(name).getFullList()] as const,
      ),
    )
      .then((entries) => {
        if (active) setRelatedOptions(Object.fromEntries(entries));
      })
      .catch((error: unknown) => {
        if (active) {
          setLoadError(
            pocketbaseErrorMessage(
              error,
              "Could not load related records for this form.",
            ),
          );
        }
      });
    return () => {
      active = false;
    };
  }, [relationCollections]);

  const beginCreate = () => {
    manuallyEditedFields.current.clear();
    setSelectedRecord(undefined);
    setValues({
      ...Object.fromEntries(
        fields.map((field) => [
          field.name,
          field.type === "boolean"
            ? false
            : field.type === "artists"
              ? []
              : field.type === "json"
                ? "{}"
                : field.multiple
                  ? []
                  : "",
        ]),
      ),
      ...defaultValues,
    });
    setFiles({});
    setRemovedFiles({});
    setDialogOpen(true);
  };

  const beginEdit = useCallback(
    (record: RecordModel) => {
      manuallyEditedFields.current.clear();
      setSelectedRecord(record);
      setValues(
        Object.fromEntries(
          fields.map((field) => {
            const value = record[field.name];
            if (field.type === "date") return [field.name, inputDate(value)];
            if (field.type === "artists")
              return [field.name, instrumentArtistRows(value)];
            if (field.type === "json")
              return [field.name, JSON.stringify(value ?? null, null, 2)];
            return [field.name, value ?? (field.multiple ? [] : "")];
          }),
        ),
      );
      setFiles({});
      setRemovedFiles({});
      setDialogOpen(true);
    },
    [fields],
  );

  const updateValue = (
    fieldName: string,
    value: unknown,
    markAsManual = false,
  ) => {
    if (markAsManual) manuallyEditedFields.current.add(fieldName);

    setValues((current) => {
      const next = { ...current, [fieldName]: value };
      if (!selectedRecord) {
        Object.entries(autoFillFields ?? {}).forEach(
          ([targetField, getValue]) => {
            if (
              targetField !== fieldName &&
              !manuallyEditedFields.current.has(targetField)
            ) {
              next[targetField] = getValue(next);
            }
          },
        );
      }
      return next;
    });
  };

  const submit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const missingField = fields.find((field) => {
      if (!field.required) return false;
      if (field.type === "boolean") return false;
      if (field.type === "file") {
        return (
          !files[field.name] &&
          !selectedRecord?.[field.name] &&
          !removedFiles[field.name]
        );
      }
      const value = values[field.name];
      return (
        value === undefined ||
        value === null ||
        value === "" ||
        (typeof value === "string" && value.trim() === "") ||
        (Array.isArray(value) && value.length === 0)
      );
    });
    if (missingField) {
      setToast({
        message: `${missingField.label} is required.`,
        severity: "error",
      });
      return;
    }

    const body = new FormData();

    try {
      if (!selectedRecord && createRecordId) {
        body.append("id", await createRecordId(values));
      }

      fields.forEach((field) => {
        if (selectedRecord && field.readOnlyOnEdit) return;
        if (field.type === "file") {
          const file = files[field.name];
          if (file) body.append(field.name, file);
          else if (removedFiles[field.name]) {
            const currentFile = selectedRecord?.[field.name];
            if (typeof currentFile === "string" && currentFile) {
              body.append(`${field.name}-`, currentFile);
            }
          }
          return;
        }

        const value = values[field.name];
        if (value === undefined) return;

        if (field.type === "json") {
          const parsed = JSON.parse(fieldValue(value)) as unknown;
          const validationMessage = field.validate?.(parsed);
          if (validationMessage) throw new Error(validationMessage);
          body.append(field.name, JSON.stringify(parsed));
          return;
        }

        if (field.type === "artists") {
          if (!Array.isArray(value)) {
            throw new Error(
              "Artist assignments must be a list of instruments.",
            );
          }
          const assignments: Record<string, string[]> = {};
          value.forEach((row) => {
            if (
              !row ||
              typeof row !== "object" ||
              !("instrument" in row) ||
              !("artists" in row) ||
              typeof row.instrument !== "string" ||
              !Array.isArray(row.artists)
            ) {
              throw new Error("Each artist assignment needs an instrument.");
            }
            const instrument = row.instrument.trim();
            const artists = row.artists
              .filter(
                (artist: unknown): artist is string =>
                  typeof artist === "string",
              )
              .map((artist: string) => artist.trim())
              .filter(Boolean);
            if (!instrument && artists.length > 0) {
              throw new Error(
                "Enter an instrument for each assigned group of artists.",
              );
            }
            if (instrument) {
              assignments[instrument] = [
                ...new Set([...(assignments[instrument] ?? []), ...artists]),
              ];
            }
          });
          body.append(field.name, JSON.stringify(assignments));
          return;
        }

        if (field.type === "date") {
          if (value && Number.isNaN(new Date(fieldValue(value)).getTime())) {
            throw new Error(`${field.label} must be a valid date.`);
          }
          body.append(
            field.name,
            value ? new Date(fieldValue(value)).toISOString() : "",
          );
          return;
        }

        if (Array.isArray(value)) {
          body.append(field.name, JSON.stringify(value));
          return;
        }

        if (
          field.type === "number" &&
          value !== "" &&
          !Number.isFinite(Number(fieldValue(value)))
        ) {
          throw new Error(`${field.label} must be a valid number.`);
        }

        body.append(
          field.name,
          field.type === "number" && value === "" ? "0" : fieldValue(value),
        );
      });
    } catch (error) {
      setToast({
        message: pocketbaseErrorMessage(
          error,
          "Check the form values and try again.",
        ),
        severity: "error",
      });
      return;
    }

    setSaving(true);
    try {
      if (selectedRecord) {
        await db.collection(collection).update(selectedRecord.id, body);
        setToast({ message: `${itemLabel} updated.`, severity: "success" });
      } else {
        await db.collection(collection).create(body);
        setToast({ message: `${itemLabel} created.`, severity: "success" });
      }
      setDialogOpen(false);
      await loadRecords();
    } catch (error) {
      setToast({
        message: pocketbaseErrorMessage(
          error,
          `Could not save ${itemLabel.toLowerCase()}.`,
        ),
        severity: "error",
      });
    } finally {
      setSaving(false);
    }
  };

  const remove = useCallback(
    async (record: RecordModel) => {
      const label =
        fieldValue(record.name) || fieldValue(record.title) || itemLabel;
      if (!window.confirm(`Delete "${label}"? This cannot be undone.`)) return;
      try {
        await db.collection(collection).delete(record.id);
        setToast({ message: `${itemLabel} deleted.`, severity: "success" });
        await loadRecords();
      } catch (error) {
        setToast({
          message: pocketbaseErrorMessage(
            error,
            `Could not delete ${itemLabel.toLowerCase()}.`,
          ),
          severity: "error",
        });
      }
    },
    [collection, itemLabel, loadRecords],
  );

  const columns = useMemo<GridColDef<RecordModel>[]>(() => {
    const dataColumns = fields
      .filter((field) => field.table !== false)
      .map(
        (field): GridColDef<RecordModel> => ({
          field: field.name,
          headerName: field.label,
          flex: field.type === "multiline" || field.type === "json" ? 2 : 1,
          minWidth: field.type === "boolean" ? 110 : 150,
          valueFormatter: (value) => {
            if (field.type === "boolean") return value ? "Yes" : "No";
            if (field.type === "json") return fieldValue(value);
            if (field.type === "date" && value) {
              const date = new Date(fieldValue(value));
              return Number.isNaN(date.getTime())
                ? fieldValue(value)
                : date.toLocaleString();
            }
            if (field.type === "relation" && field.collection) {
              const options = relatedOptions[field.collection] ?? [];
              const ids = Array.isArray(value) ? value : [value];
              return ids
                .map((id) => {
                  const related = options.find((option) => option.id === id);
                  return related
                    ? fieldValue(related[field.optionLabel ?? "name"])
                    : fieldValue(id);
                })
                .filter(Boolean)
                .join(", ");
            }
            return fieldValue(value);
          },
        }),
      );

    dataColumns.push({
      field: "__actions",
      headerName: "Actions",
      width: 104,
      sortable: false,
      filterable: false,
      disableColumnMenu: true,
      renderCell: ({ row }) => (
        <Stack direction="row" sx={{ alignItems: "center" }}>
          <Tooltip title="Edit">
            <IconButton
              aria-label={`Edit ${title.toLowerCase()}`}
              size="small"
              onClick={() => beginEdit(row)}
            >
              <EditOutlined fontSize="small" />
            </IconButton>
          </Tooltip>
          {allowDelete && (
            <Tooltip title="Delete">
              <IconButton
                aria-label={`Delete ${title.toLowerCase()}`}
                size="small"
                color="error"
                onClick={() => void remove(row)}
              >
                <Delete fontSize="small" />
              </IconButton>
            </Tooltip>
          )}
        </Stack>
      ),
    });
    return dataColumns;
  }, [allowDelete, beginEdit, fields, relatedOptions, remove, title]);

  const visibleRecords = useMemo(() => {
    const query = search.trim().toLocaleLowerCase();
    if (!query) return records;
    return records.filter((record) =>
      fields.some((field) => {
        const value = record[field.name];
        const displayValue =
          field.type === "relation" && field.collection
            ? (relatedOptions[field.collection] ?? [])
                .filter((option) =>
                  (Array.isArray(value) ? value : [value]).includes(option.id),
                )
                .map((option) =>
                  fieldValue(option[field.optionLabel ?? "name"]),
                )
                .join(" ")
            : fieldValue(value);
        return displayValue.toLocaleLowerCase().includes(query);
      }),
    );
  }, [fields, records, relatedOptions, search]);

  const handleOpen: GridEventListener<"rowDoubleClick"> = (event) => {
    onOpen?.(event.row);
  };

  return (
    <Stack spacing={2}>
      <Stack
        direction={{ xs: "column", sm: "row" }}
        spacing={1}
        sx={{ alignItems: { sm: "center" } }}
      >
        <Typography variant="h5" sx={{ flexGrow: 1 }}>
          {title}
        </Typography>
        <TextField
          size="small"
          label={`Search ${title.toLowerCase()}`}
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          sx={{ width: { xs: "100%", sm: 280 } }}
        />
        <Tooltip title="Refresh">
          <IconButton
            aria-label={`Refresh ${title.toLowerCase()}`}
            onClick={() => void loadRecords()}
          >
            <Refresh />
          </IconButton>
        </Tooltip>
        <Button variant="contained" startIcon={<Add />} onClick={beginCreate}>
          Add {itemLabel}
        </Button>
      </Stack>

      {loadError && (
        <Alert
          severity="error"
          action={
            <Button color="inherit" onClick={() => window.location.reload()}>
              Reload
            </Button>
          }
        >
          {loadError}
        </Alert>
      )}

      <DataGrid
        autoHeight
        rows={visibleRecords}
        columns={columns}
        loading={loading}
        onRowDoubleClick={onOpen ? handleOpen : undefined}
        pageSizeOptions={[10, 25, 50, 100]}
        initialState={{
          pagination: { paginationModel: { pageSize: 25, page: 0 } },
          sorting: sort
            ? {
                sortModel: [
                  {
                    field: sort.replace(/^[+-]/, ""),
                    sort: sort.startsWith("-") ? "desc" : "asc",
                  },
                ],
              }
            : undefined,
        }}
        localeText={{
          noRowsLabel: search ? "No matching records" : "No records yet",
          footerRowSelected: () =>
            onOpen ? "Double click a row to open it" : "",
        }}
        sx={{
          minHeight: 360,
          borderRadius: 2,
          "& .MuiDataGrid-columnHeaders": { bgcolor: "action.hover" },
        }}
      />

      <Dialog
        open={dialogOpen}
        onClose={() => !saving && setDialogOpen(false)}
        fullWidth
        maxWidth="sm"
      >
        <form onSubmit={(event) => void submit(event)}>
          <DialogTitle>
            {selectedRecord ? `Edit ${itemLabel}` : `Add ${itemLabel}`}
          </DialogTitle>
          <DialogContent>
            <Stack spacing={2} sx={{ pt: 1 }}>
              {fields.map((field) => {
                if (field.type === "boolean") {
                  return (
                    <FormControlLabel
                      key={field.name}
                      label={field.label}
                      control={
                        <Checkbox
                          checked={Boolean(values[field.name])}
                          onChange={(event) =>
                            updateValue(field.name, event.target.checked)
                          }
                        />
                      }
                    />
                  );
                }

                if (field.type === "artists") {
                  const rows = instrumentArtistRows(values[field.name]);
                  const selectedPerformance =
                    typeof values.performance === "string"
                      ? (relatedOptions.confluencePerformances ?? []).find(
                          (record) => record.id === values.performance,
                        )
                      : undefined;
                  const selectedSeason = selectedPerformance?.season;
                  const artistOptions =
                    typeof selectedSeason === "string" && field.collection
                      ? (relatedOptions[field.collection] ?? [])
                          .filter(
                            (member) =>
                              Array.isArray(member.seasons) &&
                              member.seasons.includes(selectedSeason),
                          )
                          .map((member) =>
                            fieldValue(member[field.optionLabel ?? "name"]),
                          )
                          .filter(Boolean)
                      : [];

                  return (
                    <Stack key={field.name} spacing={2}>
                      <Typography variant="subtitle2">{field.label}</Typography>
                      {rows.map((row, index) => (
                        <Stack
                          key={`${field.name}-${index}`}
                          direction={{ xs: "column", sm: "row" }}
                          spacing={1}
                          sx={{ alignItems: { sm: "flex-start" } }}
                        >
                          <TextField
                            label="Instrument"
                            value={row.instrument}
                            onChange={(event) => {
                              const updated = [...rows];
                              updated[index] = {
                                ...row,
                                instrument: event.target.value,
                              };
                              updateValue(field.name, updated);
                            }}
                            sx={{ minWidth: { sm: 180 } }}
                          />
                          <Autocomplete
                            multiple
                            disabled={typeof selectedSeason !== "string"}
                            options={artistOptions}
                            value={row.artists}
                            onChange={(_, artists) => {
                              const updated = [...rows];
                              updated[index] = {
                                ...row,
                                artists: artists.filter(
                                  (artist): artist is string =>
                                    typeof artist === "string",
                                ),
                              };
                              updateValue(field.name, updated);
                            }}
                            renderInput={(params) => (
                              <TextField
                                {...params}
                                label="Artists"
                                placeholder="Select or type a name"
                                helperText={
                                  typeof selectedSeason === "string"
                                    ? undefined
                                    : "Select a performance to see its season's members."
                                }
                              />
                            )}
                            sx={{ flexGrow: 1 }}
                          />
                          <IconButton
                            aria-label={`Remove ${row.instrument || "instrument"} assignment`}
                            color="error"
                            onClick={() =>
                              updateValue(
                                field.name,
                                rows.filter(
                                  (_, rowIndex) => rowIndex !== index,
                                ),
                              )
                            }
                          >
                            <Delete />
                          </IconButton>
                        </Stack>
                      ))}
                      <Button
                        startIcon={<Add />}
                        onClick={() =>
                          updateValue(field.name, [
                            ...rows,
                            { instrument: "", artists: [] },
                          ])
                        }
                        sx={{ alignSelf: "flex-start" }}
                      >
                        Add instrument
                      </Button>
                    </Stack>
                  );
                }

                if (field.type === "file") {
                  const existingName = selectedRecord?.[field.name];
                  const existingUrl =
                    typeof existingName === "string" && existingName
                      ? db.files.getURL(selectedRecord, existingName)
                      : undefined;
                  return (
                    <Stack key={field.name} spacing={1}>
                      <Typography variant="body2">{field.label}</Typography>
                      {existingUrl && (
                        <Stack
                          direction="row"
                          spacing={1}
                          sx={{ alignItems: "center" }}
                        >
                          <Button
                            component="a"
                            href={existingUrl}
                            target="_blank"
                            rel="noreferrer"
                            endIcon={<OpenInNew />}
                          >
                            View current file
                          </Button>
                          <FormControlLabel
                            control={
                              <Checkbox
                                checked={Boolean(removedFiles[field.name])}
                                onChange={(event) =>
                                  setRemovedFiles((current) => ({
                                    ...current,
                                    [field.name]: event.target.checked,
                                  }))
                                }
                              />
                            }
                            label="Remove"
                          />
                        </Stack>
                      )}
                      <Button component="label" variant="outlined">
                        {files[field.name]?.name ?? "Choose file"}
                        <input
                          hidden
                          type="file"
                          onChange={(event) => {
                            const file = event.target.files?.[0];
                            if (file) {
                              setFiles((current) => ({
                                ...current,
                                [field.name]: file,
                              }));
                              setRemovedFiles((current) => ({
                                ...current,
                                [field.name]: false,
                              }));
                            }
                          }}
                        />
                      </Button>
                    </Stack>
                  );
                }

                if (field.readOnlyOnEdit && selectedRecord) {
                  return (
                    <TextField
                      key={field.name}
                      label={field.label}
                      value={values[field.name] ?? ""}
                      disabled
                    />
                  );
                }

                if (field.type === "select" || field.type === "relation") {
                  const options =
                    field.options ??
                    (field.collection
                      ? (relatedOptions[field.collection] ?? []).map(
                          (option) => ({
                            value: field.type === "relation" ? option.id : "",
                            label: fieldValue(
                              option[field.optionLabel ?? "name"],
                            ),
                          }),
                        )
                      : []);
                  return (
                    <TextField
                      key={field.name}
                      select
                      label={field.label}
                      value={values[field.name] ?? (field.multiple ? [] : "")}
                      required={field.required}
                      slotProps={{
                        select: { multiple: field.multiple },
                      }}
                      onChange={(event) =>
                        updateValue(
                          field.name,
                          field.multiple &&
                            typeof event.target.value === "string"
                            ? event.target.value.split(",")
                            : event.target.value,
                        )
                      }
                    >
                      {!field.multiple && !field.required && (
                        <MenuItem value="">None</MenuItem>
                      )}
                      {options.map((option) => (
                        <MenuItem key={option.value} value={option.value}>
                          {option.label}
                        </MenuItem>
                      ))}
                    </TextField>
                  );
                }

                return (
                  <TextField
                    key={field.name}
                    label={field.label}
                    type={
                      field.type === "number"
                        ? "number"
                        : field.type === "url"
                          ? "url"
                          : field.type === "date"
                            ? "datetime-local"
                            : "text"
                    }
                    multiline={
                      field.type === "multiline" || field.type === "json"
                    }
                    minRows={field.type === "json" ? 5 : 2}
                    required={field.required}
                    helperText={
                      !selectedRecord && autoFillFields?.[field.name]
                        ? "Auto-filled from the selected video details. Edit to use a custom value."
                        : undefined
                    }
                    value={values[field.name] ?? ""}
                    onChange={(event) =>
                      updateValue(
                        field.name,
                        field.type === "number" && event.target.value !== ""
                          ? Number(event.target.value)
                          : event.target.value,
                        autoFillFields?.[field.name] !== undefined,
                      )
                    }
                  />
                );
              })}
            </Stack>
          </DialogContent>
          <DialogActions sx={{ px: 3, pb: 2 }}>
            <Button onClick={() => setDialogOpen(false)} disabled={saving}>
              Cancel
            </Button>
            <Button variant="contained" type="submit" disabled={saving}>
              {saving ? "Saving…" : "Save"}
            </Button>
          </DialogActions>
        </form>
      </Dialog>

      <Snackbar
        open={Boolean(toast?.message)}
        autoHideDuration={5000}
        onClose={() => setToast(undefined)}
      >
        <Alert
          severity={toast?.severity ?? "success"}
          onClose={() => setToast(undefined)}
        >
          {toast?.message}
        </Alert>
      </Snackbar>
    </Stack>
  );
};

export default CollectionManager;
