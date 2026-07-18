import { IncomingMessage, ServerResponse } from 'http';
import { PersistenciaServicio } from '../services/persistenciaService';
import { Cliente } from '../models/cliente';
import { Producto } from '../models/producto';

/**
 * Función auxiliar para capturar de forma asíncrona el cuerpo (body) de una petición HTTP
 */
function obtenerCuerpoPeticion(req: IncomingMessage): Promise<string> {
    return new Promise((resolver, rechazar) => {
        let cuerpo = '';
        req.on('data', (chunk: Buffer) => {
            cuerpo += chunk.toString();
        });
        req.on('end', () => {
            resolver(cuerpo);
        });
        req.on('error', (err: Error) => {
            rechazar(err);
        });
    });
}

/**
 * Enrutador asíncrono compatible con un CRUD completo (GET, POST, PUT, DELETE) desde Postman.
 */
export async function routes(req: IncomingMessage, res: ServerResponse): Promise<void> {
    const urlCompleta = req.url || '';
    const metodo = req.method || 'GET';

    // Parseamos la URL para poder capturar Query Params (ej. ?id=1)
    const urlParseada = new URL(urlCompleta, `http://${req.headers.host || 'localhost'}`);
    const rutaBase = urlParseada.pathname;
    const idParam = urlParseada.searchParams.get('id');

    // Cabeceras HTTP estándar para formato JSON y soporte de CORS
    res.setHeader('Content-Type', 'application/json');
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

    if (metodo === 'OPTIONS') {
        res.writeHead(204);
        res.end();
        return;
    }

    try {
        // ====================================================================
        // CRUD: CLIENTES (/api/clientes)
        // ====================================================================
        if (rutaBase === '/api/clientes') {
            
            // 1. GET: Obtener todos los clientes
            if (metodo === 'GET') {
                const clientes = await PersistenciaServicio.leerDatos<Cliente>('clientes.json');
                res.writeHead(200);
                res.end(JSON.stringify(clientes));
                return;
            }

            // 2. POST: Crear cliente
            if (metodo === 'POST') {
                const cuerpoRaw = await obtenerCuerpoPeticion(req);
                const nuevoCliente: Partial<Cliente> = JSON.parse(cuerpoRaw);

                if (!nuevoCliente.nombreCompleto || !nuevoCliente.correo || !nuevoCliente.correo.includes('@')) {
                    res.writeHead(400);
                    res.end(JSON.stringify({ error: '[Error]: Datos de cliente inválidos. Verifique el nombre y el correo.' }));
                    return;
                }

                const clientesExistentes = await PersistenciaServicio.leerDatos<Cliente>('clientes.json');
                const nuevoId = clientesExistentes.length > 0 ? Math.max(...clientesExistentes.map(c => c.id)) + 1 : 1;

                const clienteGuardado: Cliente = {
                    id: nuevoId,
                    nombreCompleto: nuevoCliente.nombreCompleto,
                    correo: nuevoCliente.correo,
                    activo: nuevoCliente.activo !== undefined ? nuevoCliente.activo : true
                };

                clientesExistentes.push(clienteGuardado);
                await PersistenciaServicio.guardarDatos<Cliente>('clientes.json', clientesExistentes);

                res.writeHead(201);
                res.end(JSON.stringify({ mensaje: '[Éxito]: Cliente agregado desde Postman', cliente: clienteGuardado }));
                return;
            }

            // 3. PUT: Actualizar cliente por id (ej: /api/clientes?id=1)
            if (metodo === 'PUT') {
                if (!idParam) {
                    res.writeHead(400);
                    res.end(JSON.stringify({ error: '[Error]: Debe proporcionar el parámetro id en la URL (?id=X)' }));
                    return;
                }

                const clientesExistentes = await PersistenciaServicio.leerDatos<Cliente>('clientes.json');
                const idBuscado = Number(idParam);
                const indice = clientesExistentes.findIndex(c => c.id === idBuscado);

                if (indice === -1) {
                    res.writeHead(404);
                    res.end(JSON.stringify({ error: `[Error]: No se encontró ningún cliente con el ID ${idBuscado}` }));
                    return;
                }

                const cuerpoRaw = await obtenerCuerpoPeticion(req);
                const datosActualizados: Partial<Cliente> = JSON.parse(cuerpoRaw);

                // Mezclamos los datos antiguos con los nuevos que envió Postman
                clientesExistentes[indice] = {
                    ...clientesExistentes[indice],
                    nombreCompleto: datosActualizados.nombreCompleto ?? clientesExistentes[indice].nombreCompleto,
                    correo: datosActualizados.correo ?? clientesExistentes[indice].correo,
                    activo: datosActualizados.activo !== undefined ? datosActualizados.activo : clientesExistentes[indice].activo
                };

                await PersistenciaServicio.guardarDatos<Cliente>('clientes.json', clientesExistentes);

                res.writeHead(200);
                res.end(JSON.stringify({ mensaje: '[Éxito]: Cliente actualizado correctamente', cliente: clientesExistentes[indice] }));
                return;
            }

            // 4. DELETE: Eliminar cliente por id (ej: /api/clientes?id=1)
            if (metodo === 'DELETE') {
                if (!idParam) {
                    res.writeHead(400);
                    res.end(JSON.stringify({ error: '[Error]: Debe proporcionar el parámetro id en la URL (?id=X)' }));
                    return;
                }

                const clientesExistentes = await PersistenciaServicio.leerDatos<Cliente>('clientes.json');
                const idBuscado = Number(idParam);
                const indice = clientesExistentes.findIndex(c => c.id === idBuscado);

                if (indice === -1) {
                    res.writeHead(404);
                    res.end(JSON.stringify({ error: `[Error]: No se encontró ningún cliente con el ID ${idBuscado}` }));
                    return;
                }

                // Eliminamos el cliente del arreglo
                const clienteEliminado = clientesExistentes.splice(indice, 1)[0];
                await PersistenciaServicio.guardarDatos<Cliente>('clientes.json', clientesExistentes);

                res.writeHead(200);
                res.end(JSON.stringify({ mensaje: '[Éxito]: Cliente eliminado correctamente', cliente: clienteEliminado }));
                return;
            }
        }

        // ====================================================================
        // CRUD: PRODUCTOS (/api/productos)
        // ====================================================================
        if (rutaBase === '/api/productos') {

            // 1. GET: Obtener todos los productos
            if (metodo === 'GET') {
                const productos = await PersistenciaServicio.leerDatos<Producto>('productos.json');
                res.writeHead(200);
                res.end(JSON.stringify(productos));
                return;
            }

            // 2. POST: Crear producto
            if (metodo === 'POST') {
                const cuerpoRaw = await obtenerCuerpoPeticion(req);
                const nuevoProducto: Partial<Producto> = JSON.parse(cuerpoRaw);

                const precio = Number(nuevoProducto.precio);
                const stock = Number(nuevoProducto.stock);

                if (!nuevoProducto.nombre || isNaN(precio) || isNaN(stock) || precio <= 0 || stock < 0) {
                    res.writeHead(400);
                    res.end(JSON.stringify({ error: '[Error]: Datos de producto inválidos. El precio debe ser mayor a 0 y el stock mayor o igual a 0.' }));
                    return;
                }

                const productosExistentes = await PersistenciaServicio.leerDatos<Producto>('productos.json');
                const nuevoId = productosExistentes.length > 0 ? Math.max(...productosExistentes.map(p => p.id)) + 1 : 1;

                const productoGuardado: Producto = {
                    id: nuevoId,
                    nombre: nuevoProducto.nombre,
                    precio,
                    stock
                };

                productosExistentes.push(productoGuardado);
                await PersistenciaServicio.guardarDatos<Producto>('productos.json', productosExistentes);

                res.writeHead(201);
                res.end(JSON.stringify({ mensaje: '[Éxito]: Producto agregado desde Postman', producto: productoGuardado }));
                return;
            }

            // 3. PUT: Actualizar producto por id (ej: /api/productos?id=1)
            if (metodo === 'PUT') {
                if (!idParam) {
                    res.writeHead(400);
                    res.end(JSON.stringify({ error: '[Error]: Debe proporcionar el parámetro id en la URL (?id=X)' }));
                    return;
                }

                const productosExistentes = await PersistenciaServicio.leerDatos<Producto>('productos.json');
                const idBuscado = Number(idParam);
                const indice = productosExistentes.findIndex(p => p.id === idBuscado);

                if (indice === -1) {
                    res.writeHead(404);
                    res.end(JSON.stringify({ error: `[Error]: No se encontró ningún producto con el ID ${idBuscado}` }));
                    return;
                }

                const cuerpoRaw = await obtenerCuerpoPeticion(req);
                const datosActualizados: Partial<Producto> = JSON.parse(cuerpoRaw);

                const nuevoPrecio = datosActualizados.precio !== undefined ? Number(datosActualizados.precio) : productosExistentes[indice].precio;
                const nuevoStock = datosActualizados.stock !== undefined ? Number(datosActualizados.stock) : productosExistentes[indice].stock;

                if (isNaN(nuevoPrecio) || isNaN(nuevoStock) || nuevoPrecio <= 0 || nuevoStock < 0) {
                    res.writeHead(400);
                    res.end(JSON.stringify({ error: '[Error]: Datos de producto inválidos para actualizar. El precio debe ser mayor a 0 y el stock mayor o igual a 0.' }));
                    return;
                }

                productosExistentes[indice] = {
                    ...productosExistentes[indice],
                    nombre: datosActualizados.nombre ?? productosExistentes[indice].nombre,
                    precio: nuevoPrecio,
                    stock: nuevoStock
                };

                await PersistenciaServicio.guardarDatos<Producto>('productos.json', productosExistentes);

                res.writeHead(200);
                res.end(JSON.stringify({ mensaje: '[Éxito]: Producto actualizado correctamente', producto: productosExistentes[indice] }));
                return;
            }

            // 4. DELETE: Eliminar producto por id (ej: /api/productos?id=1)
            if (metodo === 'DELETE') {
                if (!idParam) {
                    res.writeHead(400);
                    res.end(JSON.stringify({ error: '[Error]: Debe proporcionar el parámetro id en la URL (?id=X)' }));
                    return;
                }

                const productosExistentes = await PersistenciaServicio.leerDatos<Producto>('productos.json');
                const idBuscado = Number(idParam);
                const indice = productosExistentes.findIndex(p => p.id === idBuscado);

                if (indice === -1) {
                    res.writeHead(404);
                    res.end(JSON.stringify({ error: `[Error]: No se encontró ningún producto con el ID ${idBuscado}` }));
                    return;
                }

                const productoEliminado = productosExistentes.splice(indice, 1)[0];
                await PersistenciaServicio.guardarDatos<Producto>('productos.json', productosExistentes);

                res.writeHead(200);
                res.end(JSON.stringify({ mensaje: '[Éxito]: Producto eliminado correctamente', producto: productoEliminado }));
                return;
            }
        }

        // Si la ruta o el método HTTP no coinciden
        res.writeHead(404);
        res.end(JSON.stringify({ error: 'Ruta o método no disponible en el servidor.' }));

    } catch (error: any) {
        res.writeHead(500);
        res.end(JSON.stringify({ error: 'Error interno en la ejecución de la ruta local', detalle: error.message }));
    }
}