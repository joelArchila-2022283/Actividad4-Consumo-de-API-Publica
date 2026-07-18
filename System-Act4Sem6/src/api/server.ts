import { createServer, IncomingMessage, ServerResponse } from "http";
import { routes } from "./router";

export class ServidorApi {
    private servidor;
    private puerto: number = 3000;

    constructor() {
        this.servidor = createServer(async (req: IncomingMessage, res: ServerResponse) => {
            await routes(req, res);
        });
    }

    public iniciar(): void {
        this.servidor.listen(this.puerto, () => {
            console.log("==========================================");
            console.log("Servidor iniciado");
            console.log(`http://localhost:${this.puerto}`);
            console.log("==========================================");
        });
    }

    public detener(): void {
        this.servidor.close(() => {
            console.log('[Servidor]: Detenido de manera segura.');
        });
    }
}