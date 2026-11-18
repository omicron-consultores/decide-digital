import { toNextJsHandler } from "better-auth/next-js";

import { auth } from "@/server/auth/auth";

// Todas las rutas HTTP de Better Auth: /api/auth/sign-in/email, /api/auth/two-factor/*…
export const { GET, POST } = toNextJsHandler(auth);
