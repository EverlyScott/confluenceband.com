"use client";

import db from "@/lib/db";
import { useClerk, SignInButton } from "@clerk/nextjs";
import {
  Alert,
  Box,
  Button,
  CircularProgress,
  Container,
  Stack,
  Typography,
} from "@mui/material";
import type { Users } from "@/lib/db";
import type { IPBAuth } from "../api/pb-auth/route";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type PropsWithChildren,
} from "react";

type ManageAuthValue = {
  user: Pick<Users, "id" | "clerkId" | "role"> | null;
};

const ManageAuthContext = createContext<ManageAuthValue>({ user: null });

export function useManageAuth() {
  return useContext(ManageAuthContext);
}

function tokenExpiry(token: string): number | undefined {
  try {
    const tokenPayload = token.split(".")[1];
    if (!tokenPayload) return undefined;
    const base64 = tokenPayload.replace(/-/g, "+").replace(/_/g, "/");
    const payload = JSON.parse(
      atob(base64.padEnd(Math.ceil(base64.length / 4) * 4, "=")),
    ) as { exp?: unknown };

    return typeof payload.exp === "number" ? payload.exp * 1000 : undefined;
  } catch {
    return undefined;
  }
}

const PbAuth: React.FC<PropsWithChildren> = ({ children }) => {
  const clerk = useClerk();
  const [user, setUser] = useState<ManageAuthValue["user"]>(null);
  const [token, setToken] = useState<string>();
  const [status, setStatus] = useState<"loading" | "ready" | "error">(
    "loading",
  );
  const [error, setError] = useState<string>();

  const authenticate = useCallback(async () => {
    if (!clerk.isSignedIn) return;

    setStatus((current) => (current === "ready" ? current : "loading"));
    setError(undefined);

    try {
      const clerkToken = await clerk.session?.getToken();
      if (!clerkToken) {
        throw new Error("Your Clerk session could not be refreshed.");
      }

      const response = await fetch("/api/pb-auth", {
        headers: { Authorization: `Bearer ${clerkToken}` },
        cache: "no-store",
      });
      const payload = (await response.json()) as IPBAuth | { error?: string };

      if (!response.ok || !("token" in payload)) {
        throw new Error(
          "error" in payload
            ? (payload.error ?? "Management sign-in failed.")
            : "Management sign-in failed.",
        );
      }

      db.authStore.save(payload.token, payload.user);
      setUser(payload.user);
      setToken(payload.token);
      setStatus("ready");
    } catch (authError) {
      db.authStore.clear();
      setUser(null);
      setToken(undefined);
      setError(
        authError instanceof Error
          ? authError.message
          : "Management sign-in failed.",
      );
      setStatus("error");
    }
  }, [clerk.isSignedIn, clerk.session]);

  useEffect(() => {
    if (!clerk.isSignedIn) {
      db.authStore.clear();
      setUser(null);
      setToken(undefined);
      setError(undefined);
      setStatus("loading");
      return;
    }

    void authenticate();
  }, [authenticate, clerk.isSignedIn]);

  useEffect(() => {
    if (!token) return;
    const expiry = tokenExpiry(token);
    if (expiry === undefined) return;

    const refreshIn = Math.max(expiry - Date.now() - 60_000, 0);
    const timeout = window.setTimeout(() => void authenticate(), refreshIn);
    return () => window.clearTimeout(timeout);
  }, [authenticate, token]);

  if (!clerk.isSignedIn) {
    return (
      <Container maxWidth="sm" sx={{ py: 8 }}>
        <Stack spacing={2} sx={{ alignItems: "flex-start" }}>
          <Typography variant="h4">Management sign in</Typography>
          <Typography color="text.secondary">
            Sign in with your authorized Confluence account to continue.
          </Typography>
          <SignInButton mode="modal">
            <Button variant="contained">Sign in</Button>
          </SignInButton>
        </Stack>
      </Container>
    );
  }

  if (status === "loading") {
    return (
      <Box
        sx={{
          minHeight: "100vh",
          display: "grid",
          placeItems: "center",
        }}
      >
        <CircularProgress aria-label="Signing in" />
      </Box>
    );
  }

  if (status === "error") {
    return (
      <Container maxWidth="sm" sx={{ py: 8 }}>
        <Stack spacing={2}>
          <Alert severity="error">{error}</Alert>
          <Button variant="contained" onClick={() => void authenticate()}>
            Retry
          </Button>
        </Stack>
      </Container>
    );
  }

  if (user?.role !== "owner" && user?.role !== "director") {
    return (
      <Container maxWidth="sm" sx={{ py: 8 }}>
        <Alert severity="warning">
          Your account is signed in but does not have management access. Ask a
          Confluence owner to assign the appropriate role.
        </Alert>
      </Container>
    );
  }

  return (
    <ManageAuthContext.Provider value={{ user }}>
      {children}
    </ManageAuthContext.Provider>
  );
};

export default PbAuth;
