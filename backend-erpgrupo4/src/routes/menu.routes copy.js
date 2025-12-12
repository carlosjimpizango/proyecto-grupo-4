// src/routes/menu.routes.js
import { getPool, sql } from "../config/db.js";
import { requireAuth } from "../middleware/auth.js";

/**
 * GET /api/menu?aplicacion=Ventas
 * Devuelve el MENÚ PRINCIPAL (Clientes, Productos, etc.)
 * para el usuario autenticado y la aplicación indicada.
 */
export async function getMenuPrincipal(req, res, next) {
  try {
    const userId = req.user?.IdUsuario;
    const appName = req.query.aplicacion || "Ventas"; // puedes cambiar el default

    if (!userId) {
      return res.status(401).json({ message: "No autenticado" });
    }

    const pool = await getPool();
    const request = pool.request();

    request.input("IdUsuario", sql.Int, userId);
    request.input("NombreAplicacion", sql.VarChar(100), appName);

    const result = await request.query(`
      SELECT
          m.IdMenu,
          m.NombreMenu,
          m.Icono,
          m.Orden,
          -- agrego flags agregados a nivel menú (por si luego los usas)
          MAX(CASE WHEN per.PermiteCrear = 1 THEN 1 ELSE 0 END) AS PermiteCrear,
          MAX(CASE WHEN per.PermiteLeer = 1 THEN 1 ELSE 0 END) AS PermiteLeer,
          MAX(CASE WHEN per.PermiteActualizar = 1 THEN 1 ELSE 0 END) AS PermiteActualizar,
          MAX(CASE WHEN per.PermiteEliminar = 1 THEN 1 ELSE 0 END) AS PermiteEliminar
      FROM dbo.Usuarios u
      JOIN dbo.UsuariosPerfiles upf   ON upf.IdUsuario = u.IdUsuario
      JOIN dbo.Perfiles p             ON p.IdPerfil   = upf.IdPerfil
      JOIN dbo.Permisos per           ON per.IdPerfil = p.IdPerfil
      JOIN dbo.OpcionesMenu om        ON om.IdOpcion  = per.IdOpcion
      JOIN dbo.Menus m                ON m.IdMenu     = om.IdMenu
      JOIN dbo.Aplicaciones a         ON a.IdAplicacion = m.IdAplicacion
      WHERE
          u.IdUsuario = @IdUsuario
          AND a.NombreAplicacion = @NombreAplicacion
          AND per.PermiteLeer = 1
      GROUP BY
          m.IdMenu, m.NombreMenu, m.Icono, m.Orden
      ORDER BY
          m.Orden;
    `);

    return res.json(result.recordset);
  } catch (err) {
    console.error("Error en GET /api/menu:", err);
    return res.status(500).json({ message: "Error interno al obtener menú" });
  }
}

/**
 * GET /api/menu/:idMenu/opciones?aplicacion=Ventas
 * Devuelve las OPCIONES de un menú (Crear Cliente, Editar, etc.)
 * con los permisos CRUD para el usuario autenticado.
 */
export async function getOpcionesMenu(req, res, next) {
  try {
    const userId = req.user?.IdUsuario;
    const { idMenu } = req.params;
    const appName = req.query.aplicacion || "Ventas";

    if (!userId) {
      return res.status(401).json({ message: "No autenticado" });
    }

    const pool = await getPool();
    const request = pool.request();

    request.input("IdUsuario", sql.Int, userId);
    request.input("IdMenu", sql.Int, Number(idMenu));
    request.input("NombreAplicacion", sql.VarChar(100), appName);

    const result = await request.query(`
      SELECT
          om.IdOpcion,
          om.NombreOpcion,
          om.Ruta,
          om.Orden,
          per.PermiteCrear,
          per.PermiteLeer,
          per.PermiteActualizar,
          per.PermiteEliminar
      FROM dbo.Usuarios u
      JOIN dbo.UsuariosPerfiles upf   ON upf.IdUsuario = u.IdUsuario
      JOIN dbo.Perfiles p             ON p.IdPerfil   = upf.IdPerfil
      JOIN dbo.Permisos per           ON per.IdPerfil = p.IdPerfil
      JOIN dbo.OpcionesMenu om        ON om.IdOpcion  = per.IdOpcion
      JOIN dbo.Menus m                ON m.IdMenu     = om.IdMenu
      JOIN dbo.Aplicaciones a         ON a.IdAplicacion = m.IdAplicacion
      WHERE
          u.IdUsuario = @IdUsuario
          AND a.NombreAplicacion = @NombreAplicacion
          AND m.IdMenu = @IdMenu
          AND per.PermiteLeer = 1
      ORDER BY
          om.Orden;
    `);

    return res.json(result.recordset);
  } catch (err) {
    console.error("Error en GET /api/menu/:idMenu/opciones:", err);
    return res.status(500).json({ message: "Error interno al obtener opciones" });
  }
}

// Versión Router (para usar en server.js)
import express from "express";
const router = express.Router();

// Todas estas rutas requieren sesión válida
router.use(requireAuth);

router.get("/", getMenuPrincipal);
router.get("/:idMenu/opciones", getOpcionesMenu);

export default router;
