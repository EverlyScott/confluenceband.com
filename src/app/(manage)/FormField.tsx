import type { RecordModel } from "pocketbase";
import pocketbaseErrorMessage from "@/lib/pocketbaseError";
import { type RefOption, type Column } from "./columns";
import { useEffect, useState, type ChangeEvent, type ReactNode } from "react";
import {
  InputAdornment,
  MenuItem,
  TextField,
  type InputProps,
} from "@mui/material";
import { DateTimePicker } from "@mui/x-date-pickers";
import moment from "moment";

interface IProps<T extends RecordModel | undefined> {
  data: T;
  setData: React.Dispatch<React.SetStateAction<T>>;
  column: Column;
}

export default function FormField<T extends RecordModel | undefined>({
  data,
  setData,
  column,
}: IProps<T>): ReactNode {
  if (column.editingType === undefined) {
    switch (column.type) {
      case "string":
        return <StringField {...{ data, setData, column }} />;
      case "dateTime":
        return <DateField {...{ data, setData, column }} />;
      case "boolean":
        return <BooleanField {...{ data, setData, column }} />;
      case "number":
        return <NumberField {...{ data, setData, column }} />;
    }
  } else {
    switch (column.editingType) {
      case "ref":
        return <RefField {...{ data, setData, column }} />;
    }
  }
}

const generateAdornments = (column: Column, show = true): InputProps => {
  if (!show) return {};

  return {
    startAdornment: column.startAdornment ? (
      <InputAdornment position="start">{column.startAdornment}</InputAdornment>
    ) : undefined,
    endAdornment: column.endAdornment ? (
      <InputAdornment position="end">{column.endAdornment}</InputAdornment>
    ) : undefined,
  };
};

function StringField<T extends RecordModel | undefined>({
  data,
  setData,
  column,
}: IProps<T>): ReactNode {
  return (
    <TextField
      label={column.headerName}
      value={data?.[column.field] ?? ""}
      multiline={column.multiline}
      disabled={column.disabled}
      required={column.required}
      slotProps={{
        input: generateAdornments(column, !!data?.[column.field]),
      }}
      onChange={(evt) => {
        setData((oldData) => {
          return {
            ...oldData,
            [column.field]: evt.target.value,
          };
        });
      }}
    />
  );
}

function DateField<T extends RecordModel | undefined>({
  data,
  setData,
  column,
}: IProps<T>): ReactNode {
  return (
    <DateTimePicker
      label={column.headerName}
      value={
        data?.[column.field] ? moment.utc(data[column.field]).local() : null
      }
      disabled={column.disabled}
      slotProps={{
        textField: {
          required: column.required,
        },
      }}
      onChange={(value) => {
        setData((oldData) => {
          if (!value) return oldData;

          return {
            ...oldData,
            [column.field]: value.toISOString(),
          };
        });
      }}
    />
  );
}

function BooleanField<T extends RecordModel | undefined>({
  data,
  setData,
  column,
}: IProps<T>): ReactNode {
  return (
    <TextField
      select
      label={column.headerName}
      value={String(data?.[column.field] ?? false)}
      disabled={column.disabled}
      required={column.required}
      slotProps={{
        input: generateAdornments(column, !!data?.[column.field]),
      }}
      onChange={(evt) =>
        setData({
          ...data,
          [column.field]: evt.target.value === "true",
        })
      }
    >
      <MenuItem value="true">True</MenuItem>
      <MenuItem value="false">False</MenuItem>
    </TextField>
  );
}

function NumberField<T extends RecordModel | undefined>({
  data,
  setData,
  column,
}: IProps<T>): ReactNode {
  return (
    <TextField
      type="number"
      label={column.headerName}
      value={data?.[column.field] ?? ""}
      disabled={column.disabled}
      required={column.required}
      slotProps={{
        input: generateAdornments(column, !!data?.[column.field]),
      }}
      onChange={(evt: ChangeEvent<HTMLInputElement>) => {
        setData((oldData) => {
          return {
            ...oldData,
            [column.field]:
              evt.target.value === "" ? undefined : evt.target.valueAsNumber,
          };
        });
      }}
    />
  );
}

function RefField<T extends RecordModel | undefined>({
  data,
  setData,
  column,
}: IProps<T>): ReactNode {
  const [refOptions, setRefOptions] = useState<RefOption[]>([]);
  const [error, setError] = useState<string>();

  useEffect(() => {
    let active = true;
    if (column.fetchRefOptions === undefined) {
      setError("Reference options are not configured.");
      return;
    }
    void Promise.resolve(column.fetchRefOptions())
      .then((options) => {
        if (active) setRefOptions(options);
      })
      .catch((loadError: unknown) => {
        if (active) {
          setError(
            pocketbaseErrorMessage(
              loadError,
              "Could not load reference options.",
            ),
          );
        }
      });
    return () => {
      active = false;
    };
  }, [column]);

  return (
    <TextField
      select
      label={column.headerName}
      value={data?.[column.field] ?? ""}
      disabled={column.disabled}
      required={column.required}
      error={Boolean(error)}
      helperText={error}
      slotProps={{
        input: {
          ...generateAdornments(column, Boolean(data?.[column.field])),
        },
      }}
      onChange={(evt) => {
        setData({
          ...data,
          [column.field]: evt.target.value,
        });
      }}
    >
      {refOptions.map((ref) => {
        return (
          <MenuItem value={ref.id} key={ref.id}>
            {ref.name}
          </MenuItem>
        );
      })}
    </TextField>
  );
}
