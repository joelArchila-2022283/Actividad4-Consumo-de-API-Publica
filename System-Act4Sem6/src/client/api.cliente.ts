import { Cliente } from '../models/cliente';
import { PersistenciaServicio } from '../services/persistenciaService';

export class ApiCliente {
    private static readonly URL_API_PUBLICA = 'https://jsonplaceholder.typicode.com/users';

    static async importarClientesExternos(): Promise<Cliente[]> {
        const tiempoInicioAbsoluto = performance.now();
        console.log(`\n[Cronómetro]: Iniciando petición asíncrona hacia la API externa...`);

        try {
            const controladorAbortar = new AbortController();
            const limiteDeTiempo = setTimeout(() => controladorAbortar.abort(), 5000);

            const tiempoPeticionInicio = performance.now();
            const respuesta = await fetch(this.URL_API_PUBLICA, { signal: controladorAbortar.signal });
            clearTimeout(limiteDeTiempo);

            const tiempoPeticionFin = performance.now();
            console.log(`[Cronómetro]: Red y Handshake completados en ${((tiempoPeticionFin - tiempoPeticionInicio) / 1000).toFixed(4)} segundos.`);

            // Validación de códigos de estado HTTP
            if (!respuesta.ok) {
                throw new Error(`La API remota rechazó la petición. Código HTTP: ${respuesta.status}`);
            }

            const datosSucios = await respuesta.json() as any[];

            if (!Array.isArray(datosSucios)) {
                throw new TypeError('El cuerpo devuelto por el servidor no corresponde a un arreglo JSON.');
            }

            // Procesamiento de datos y mapeo al modelo de Cliente local
            const clientesProcesados: Cliente[] = datosSucios.map((usuario: any, index: number) => {
                if (!usuario.name || !usuario.email) {
                    throw new SyntaxError(`Estructura JSON rota en el índice de datos ${index}.`);
                }
                return {
                    id: usuario.id,
                    nombreCompleto: usuario.name,
                    correo: usuario.email,
                    activo: true
                };
            });

            const tiempoEscrituraInicio = performance.now();
            await PersistenciaServicio.guardarDatos<Cliente>('clientes_importados.json', clientesProcesados);
            const tiempoEscrituraFin = performance.now();

            console.log(`[Cronómetro]: Persistencia en disco finalizada en ${((tiempoEscrituraFin - tiempoEscrituraInicio) / 1000).toFixed(4)} segundos.`);

            const tiempoTotal = performance.now();
            console.log(`[Cronómetro]: Proceso general ejecutado con éxito en ${((tiempoTotal - tiempoInicioAbsoluto) / 1000).toFixed(4)} segundos.`);

            return clientesProcesados;

        } catch (error: any) {
            const tiempoFalla = performance.now();
            console.error(`\n================ ERROR ASÍNCRONO DETECTADO ================`);
            console.error(`Tiempo transcurrido hasta el fallo: ${((tiempoFalla - tiempoInicioAbsoluto) / 1000).toFixed(4)}s`);

            // Clasificación diagnóstica del error
            if (error.name === 'AbortError') {
                console.error(`[Manejador]: Conexión fallida debido a Timeout (Límite de espera excedido).`);
            } else if (error instanceof TypeError && error.message.includes('fetch failed')) {
                console.error(`[Manejador]: Error de red. No hay conexión de datos o DNS no resuelto.`);
            } else if (error instanceof SyntaxError) {
                console.error(`[Manejador]: Datos devueltos inconsistentes o corruptos.`);
            } else {
                console.error(`[Manejador]: Error inesperado -> ${error.message}`);
            }
            console.error(`============================================================\n`);

            return [];
        }
    }
}