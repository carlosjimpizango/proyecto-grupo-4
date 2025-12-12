// src/routes/menu.routes.js
import express from "express";
import { getPool, sql } from "../config/db.js";
import { requireAuth } from "../middleware/auth.js";

const router = express.Router();

// Todas estas rutas requieren sesión válida
router.use(requireAuth);

/**
 * GET /api/menu?aplicacion=Ventas
 * Devuelve el MENÚ PRINCIPAL (Clientes, Productos, etc.)
 * para el usuario autenticado y la aplicación indicada.
 */
router.get("/", async (req, res) => {
  try {
    const userId = req.user?.IdUsuario;
    const appName = req.query.aplicacion || "Ventas";

    if (!userId) {
      return res.status(401).json({ message: "No autenticado" });
    }

    const pool = await getPool();
    let request = pool.request();

    request.input("IdUsuario", sql.Int, userId);
    request.input("NombreAplicacion", sql.VarChar(100), appName);

    // 1) Intentar con el modelo de permisos (UsuariosPerfiles + Permisos)
    const result = await request.query(`
      SELECT
          m.IdMenu,
          m.NombreMenu,
          m.Icono,
          m.Orden,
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

    let rows = result.recordset || [];
    console.log("GET /api/menu -> usuario:", userId, "filas permisos:", rows.length);

    // 2) Si no hay menús por permisos, hacemos fallback: todos los menús de la aplicación
    if (!rows.length) {
      console.warn(
        "Usuario",
        userId,
        "no tiene menús por permisos, devolviendo todos los menús de la aplicación",
        appName
      );

      request = pool.request();
      request.input("NombreAplicacion", sql.VarChar(100), appName);

      const fallback = await request.query(`
        SELECT
          m.IdMenu,
          m.NombreMenu,
          m.Icono,
          m.Orden,
          1 AS PermiteCrear,
          1 AS PermiteLeer,
          1 AS PermiteActualizar,
          1 AS PermiteEliminar
        FROM dbo.Menus m
        JOIN dbo.Aplicaciones a ON a.IdAplicacion = m.IdAplicacion
        WHERE a.NombreAplicacion = @NombreAplicacion
        ORDER BY m.Orden;
      `);

      rows = fallback.recordset || [];
      console.log("GET /api/menu -> filas fallback:", rows.length);
    }

    return res.json(rows);
  } catch (err) {
    console.error("Error en GET /api/menu:", err);
    return res.status(500).json({ message: "Error interno al obtener menú" });
  }
});

/**
 * GET /api/menu/:idMenu/opciones?aplicacion=Ventas
 * Devuelve las OPCIONES de un menú (Crear Cliente, Editar, etc.)
 * con los permisos CRUD para el usuario autenticado.
 */
router.get("/:idMenu/opciones", async (req, res) => {
  try {
    const userId = req.user?.IdUsuario;
    const { idMenu } = req.params;
    const appName = req.query.aplicacion || "Ventas";

    if (!userId) {
      return res.status(401).json({ message: "No autenticado" });
    }

    const pool = await getPool();
    let request = pool.request();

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

    let rows = result.recordset || [];
    console.log(
      "GET /api/menu/" + idMenu + "/opciones -> usuario:",
      userId,
      "filas permisos:",
      rows.length
    );

    // Fallback opcional: si no hay opciones por permisos,
    // podrías devolver todas las opciones del menú.
    if (!rows.length) {
      request = pool.request();
      request.input("IdMenu", sql.Int, Number(idMenu));

      const fallback = await request.query(`
        SELECT
          om.IdOpcion,
          om.NombreOpcion,
          om.Ruta,
          om.Orden,
          1 AS PermiteCrear,
          1 AS PermiteLeer,
          1 AS PermiteActualizar,
          1 AS PermiteEliminar
        FROM dbo.OpcionesMenu om
        WHERE om.IdMenu = @IdMenu
        ORDER BY om.Orden;
      `);

      rows = fallback.recordset || [];
      console.log(
        "GET /api/menu/" + idMenu + "/opciones -> filas fallback:",
        rows.length
      );
    }

    return res.json(rows);
  } catch (err) {
    console.error("Error en GET /api/menu/:idMenu/opciones:", err);
    return res.status(500).json({ message: "Error interno al obtener opciones" });
  }
});

export default router;
