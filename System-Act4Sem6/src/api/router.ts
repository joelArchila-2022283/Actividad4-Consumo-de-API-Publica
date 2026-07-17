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
        req.on('data', (chunk) =
            cuerpo += chunk.toString();
        });
        req.on('end', () => {
            resolver(cuerpo);
        });
        req.on('error', (err) => {
            rechazar(err);
        });
    });
}

/**
 * Enrutador asíncrono compatible con solicitudes GET y POST desde Postman.
 */
export async function routes(req: IncomingMessage, res: ServerResponse): Promise<void> {
    const url = req.url || '';
    const metodo = req.method || 'GET';

    // Cabeceras HTTP estándar para formato JSON y soporte de CORS
    res.setHeader('Content-Type', 'application/json');
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

    if (metodo === 'OPTIONS') {
        res.writeHead(204);
        res.end();
        return;
    }

    try {
        // ====================================================================
        // RUTA: CLIENTES (/api/clientes)
        // ====================================================================
        if (url === '/api/clientes') {
            
            // GET: Obtener todos los clientes
            if (metodo === 'GET') {
                const clientes = await PersistenciaServicio.leerDatos<Cliente>('clientes.json');
                res.writeHead(200);
                res.end(JSON.stringify(clientes));
                return;
            }

            // POST: Agregar un cliente desde Postman
            if (metodo === 'POST') {
                const cuerpoRaw = await obtenerCuerpoPeticion(req);
                const nuevoCliente: Partial<Cliente> = JSON.parse(cuerpoRaw);

                // Validaciones requeridas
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
        }

        // ====================================================================
        // RUTA: PRODUCTOS (/api/productos)
        // ====================================================================
        if (url === '/api/productos') {

            // GET: Obtener todos los productos
            if (metodo === 'GET') {
                const productos = await PersistenciaServicio.leerDatos<Producto>('productos.json');
                res.writeHead(200);
                res.end(JSON.stringify(productos));
                return;
            }

            // POST: Agregar un producto desde Postman
            if (metodo === 'POST') {
                const cuerpoRaw = await obtenerCuerpoPeticion(req);
                const nuevoProducto: Partial<Producto> = JSON.parse(cuerpoRaw);

                // Validaciones requeridas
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
        }

        // Si la ruta o el método HTTP no coinciden
        res.writeHead(404);
        res.end(JSON.stringify({ error: 'Ruta o método no disponible en el servidor.' }));

    } catch (error: any) {
        res.writeHead(500);
        res.end(JSON.stringify({ error: 'Error interno en la ejecución de la ruta local', detalle: error.message }));
    }
}