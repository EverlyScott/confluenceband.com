"use client";

import type { GridColDef } from "@mui/x-data-grid";
import { DataGrid } from "@mui/x-data-grid";
import {
  Alert,
  IconButton,
  MenuItem,
  Snackbar,
  Stack,
  TextField,
  Tooltip,
  Typography,
} from "@mui/material";
import Save from "@mui/icons-material/Save";
import Undo from "@mui/icons-material/Undo";
import { useCallback, useEffect, useMemo, useState } from "react";
import MenuBar from "../_components/menuBar";
import TabBar from "../_components/tabBar";

type ManagementUser = {
  id: string;
  email: string;
  clerkEmail: string;
  role: "owner" | "director" | "unassigned";
};
type Role = ManagementUser["role"];

const roleLabels: Record<Role, string> = {
  owner: "Owner",
  director: "Director",
  unassigned: "No management access",
};

const UsersManagement = () => {
  const [users, setUsers] = useState<ManagementUser[]>([]);
  const [draftRoles, setDraftRoles] = useState<Record<string, Role>>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string>();
  const [notice, setNotice] = useState<string>();

  const loadUsers = useCallback(async () => {
    setLoading(true);
    setError(undefined);
    try {
      const response = await fetch("/api/manage/users", {
        cache: "no-store",
      });
      const payload = (await response.json()) as
        | ManagementUser[]
        | { error?: string };
      if (!response.ok || !Array.isArray(payload)) {
        throw new Error(
          "error" in payload ? payload.error : "Could not load users.",
        );
      }
      setUsers(payload);
      setDraftRoles({});
    } catch (loadError) {
      setError(
        loadError instanceof Error
          ? loadError.message
          : "Could not load users.",
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadUsers();
  }, [loadUsers]);

  const saveRole = useCallback(
    async (user: ManagementUser) => {
      const role = draftRoles[user.id];
      if (!role || role === user.role) return;
      if (
        !window.confirm(
          `Change ${user.clerkEmail || user.email} from ${roleLabels[user.role]} to ${roleLabels[role]}?`,
        )
      ) {
        return;
      }

      try {
        const response = await fetch("/api/manage/users", {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ id: user.id, role }),
        });
        const payload = (await response.json()) as
          | ManagementUser
          | { error?: string };
        if (!response.ok || !("id" in payload)) {
          throw new Error(
            "error" in payload ? payload.error : "Could not update this role.",
          );
        }
        setNotice(`Updated role for ${payload.clerkEmail || payload.email}.`);
        await loadUsers();
      } catch (saveError) {
        setError(
          saveError instanceof Error
            ? saveError.message
            : "Could not update this role.",
        );
      }
    },
    [draftRoles, loadUsers],
  );

  const columns = useMemo<GridColDef<ManagementUser>[]>(
    () => [
      {
        field: "clerkEmail",
        headerName: "Account",
        flex: 1,
        minWidth: 220,
        valueGetter: (_, row) => row.clerkEmail || row.email,
      },
      {
        field: "role",
        headerName: "Access",
        minWidth: 220,
        flex: 0.7,
        renderCell: ({ row }) => (
          <TextField
            select
            size="small"
            fullWidth
            value={draftRoles[row.id] ?? row.role}
            onChange={(event) =>
              setDraftRoles((current) => ({
                ...current,
                [row.id]: event.target.value as Role,
              }))
            }
            slotProps={{
              htmlInput: {
                "aria-label": `Access for ${row.clerkEmail || row.email}`,
              },
            }}
          >
            {Object.entries(roleLabels).map(([value, label]) => (
              <MenuItem key={value} value={value}>
                {label}
              </MenuItem>
            ))}
          </TextField>
        ),
      },
      {
        field: "__actions",
        headerName: "Actions",
        width: 100,
        sortable: false,
        filterable: false,
        renderCell: ({ row }) => (
          <Stack direction="row">
            <Tooltip title="Save access change">
              <span>
                <IconButton
                  aria-label={`Save access for ${row.clerkEmail || row.email}`}
                  disabled={
                    !draftRoles[row.id] || draftRoles[row.id] === row.role
                  }
                  onClick={() => void saveRole(row)}
                >
                  <Save fontSize="small" />
                </IconButton>
              </span>
            </Tooltip>
            <Tooltip title="Discard change">
              <span>
                <IconButton
                  aria-label={`Discard access change for ${row.clerkEmail || row.email}`}
                  disabled={!draftRoles[row.id]}
                  onClick={() =>
                    setDraftRoles((current) => {
                      const next = { ...current };
                      delete next[row.id];
                      return next;
                    })
                  }
                >
                  <Undo fontSize="small" />
                </IconButton>
              </span>
            </Tooltip>
          </Stack>
        ),
      },
    ],
    [draftRoles, saveRole],
  );

  return (
    <MenuBar>
      <TabBar />
      <Stack spacing={2}>
        <Typography variant="h5" sx={{ fontWeight: 700 }}>
          Authorized users
        </Typography>
        <Alert severity="info">
          Users are provisioned when they sign in with Clerk. Change access here
          or set an account to “No management access” to revoke portal access.
          Only owners can manage roles.
        </Alert>
        {error && (
          <Alert severity="error" onClose={() => setError(undefined)}>
            {error}
          </Alert>
        )}
        <DataGrid
          autoHeight
          rows={users}
          columns={columns}
          loading={loading}
          pageSizeOptions={[10, 25, 50]}
          initialState={{
            pagination: { paginationModel: { page: 0, pageSize: 25 } },
          }}
          sx={{ minHeight: 360, borderRadius: 2 }}
        />
      </Stack>
      <Snackbar
        open={Boolean(notice)}
        autoHideDuration={4000}
        message={notice}
        onClose={() => setNotice(undefined)}
      />
    </MenuBar>
  );
};

export default UsersManagement;
