"use client";

import { createContext, useContext } from "react";

/**
 * Shared shell state for signed-in screens:
 * - openMenu(): open the side menu drawer (e.g. header menu button)
 * - profile: the signed-in student's profile (null while loading)
 * - signOut(): end the session and go to sign-in
 */
export const AppShellContext = createContext({ openMenu: () => {}, profile: null, signOut: async () => {} });

export const useAppShell = () => useContext(AppShellContext);
