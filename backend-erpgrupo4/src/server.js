import "dotenv/config";
import express from "express";
import cookieParser from "cookie-parser";
import helmet from "helmet";
import cors from "cors";

import authRoutes from "./routes/auth.routes.js";
import clientesRoutes from "./routes/clientes.routes.js";
import menuRoutes from "./routes/menu.routes.js"; // ⬅️ IMPORTANTE: ruta de menú

import { requireAuth } from "./middleware/auth.js";
import { requireCsrfProtection } from "./middleware/csrf.middleware.js";

const app = express();

// ================================
// MIDDLEWARES GLOBALES
// ================================

// Seguridad básica (cabeceras)
app.use(helmet());

// JSON body parser
app.use(express.json());

// Cookies (para sid, csrf, etc.)
app.use(cookieParser());

// CORS: permitir front SAPUI5 (puerto 8080)
app.use(
  cors({
    origin: process.env.FRONTEND_ORIGIN || "http://localhost:8080",
    credentials: true // ⬅️ necesario para enviar cookie "sid"
  })
);

// ================================
// HEALTHCHECK SIMPLE
// ================================
app.get("/api/health", (req, res) => {
  res.json({ status: "ok" });
});

// ================================
// RUTAS DE AUTENTICACIÓN (PÚBLICAS)
// ================================
// /api/auth/login, /api/auth/captcha, /api/auth/logout, etc.
app.use("/api/auth", authRoutes);

// ================================
// RUTAS DE MENÚ (PROTEGIDAS SOLO POR SESIÓN)
// ================================
// Dentro de menu.routes.js ya se hace router.use(requireAuth)
app.use("/api/menu", menuRoutes);

// ================================
// RUTAS DE CLIENTES (PROTEGIDAS + CSRF)
// ================================
app.use("/api/clientes", requireAuth, requireCsrfProtection, clientesRoutes);

// ================================
// INICIO DEL SERVIDOR
// ================================
const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log("API segura escuchando en puerto " + PORT);
});
