"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.socketService = exports.SocketService = void 0;
const middleware_1 = require("./middleware");
const socket_io_1 = require("socket.io");
class SocketService {
    io;
    /**
     * 启动 io 服务器
     * @param server http 服务器
     */
    startup(server) {
        this.io = new socket_io_1.Server(server);
        this.io.on('connection', (socket) => {
            console.log(`socket ${socket.id} connected`);
            middleware_1.middlewareService.middlewareSocket.forEach((middleware) => {
                middleware.connection(socket);
            });
            socket.on('disconnect', () => {
                middleware_1.middlewareService.middlewareSocket.forEach((middleware) => {
                    middleware.disconnect(socket);
                });
            });
        });
    }
    /**
     * 断开与客户端的连接
     */
    disconnect() {
        this.io?.disconnectSockets();
    }
}
exports.SocketService = SocketService;
exports.socketService = new SocketService();
//# sourceMappingURL=data:application/json;base64,eyJ2ZXJzaW9uIjozLCJmaWxlIjoic29ja2V0LmpzIiwic291cmNlUm9vdCI6IiIsInNvdXJjZXMiOlsiLi4vLi4vc3JjL3NlcnZlci9zb2NrZXQudHMiXSwibmFtZXMiOltdLCJtYXBwaW5ncyI6Ijs7O0FBRUEsNkNBQWlEO0FBQ2pELHlDQUFtQztBQUVuQyxNQUFhLGFBQWE7SUFDZixFQUFFLENBQXFCO0lBRTlCOzs7T0FHRztJQUNILE9BQU8sQ0FBQyxNQUFnQztRQUNwQyxJQUFJLENBQUMsRUFBRSxHQUFHLElBQUksa0JBQU0sQ0FBQyxNQUFNLENBQUMsQ0FBQztRQUM3QixJQUFJLENBQUMsRUFBRSxDQUFDLEVBQUUsQ0FBQyxZQUFZLEVBQUUsQ0FBQyxNQUFXLEVBQUUsRUFBRTtZQUNyQyxPQUFPLENBQUMsR0FBRyxDQUFDLFVBQVUsTUFBTSxDQUFDLEVBQUUsWUFBWSxDQUFDLENBQUM7WUFDN0MsOEJBQWlCLENBQUMsZ0JBQWdCLENBQUMsT0FBTyxDQUFDLENBQUMsVUFBVSxFQUFFLEVBQUU7Z0JBQ3RELFVBQVUsQ0FBQyxVQUFVLENBQUMsTUFBTSxDQUFDLENBQUM7WUFDbEMsQ0FBQyxDQUFDLENBQUM7WUFDSCxNQUFNLENBQUMsRUFBRSxDQUFDLFlBQVksRUFBRSxHQUFHLEVBQUU7Z0JBQ3pCLDhCQUFpQixDQUFDLGdCQUFnQixDQUFDLE9BQU8sQ0FBQyxDQUFDLFVBQVUsRUFBRSxFQUFFO29CQUN0RCxVQUFVLENBQUMsVUFBVSxDQUFDLE1BQU0sQ0FBQyxDQUFDO2dCQUNsQyxDQUFDLENBQUMsQ0FBQztZQUNQLENBQUMsQ0FBQyxDQUFDO1FBQ1AsQ0FBQyxDQUFDLENBQUM7SUFDUCxDQUFDO0lBRUQ7O09BRUc7SUFDSCxVQUFVO1FBQ04sSUFBSSxDQUFDLEVBQUUsRUFBRSxpQkFBaUIsRUFBRSxDQUFDO0lBQ2pDLENBQUM7Q0FDSjtBQTVCRCxzQ0E0QkM7QUFFWSxRQUFBLGFBQWEsR0FBRyxJQUFJLGFBQWEsRUFBRSxDQUFDIiwic291cmNlc0NvbnRlbnQiOlsiaW1wb3J0IHR5cGUgeyBTZXJ2ZXIgYXMgSFRUUFNlcnZlciB9IGZyb20gJ2h0dHAnO1xuaW1wb3J0IHR5cGUgeyBTZXJ2ZXIgYXMgSFRUUFNTZXJ2ZXIgfSBmcm9tICdodHRwcyc7XG5pbXBvcnQgeyBtaWRkbGV3YXJlU2VydmljZSB9IGZyb20gJy4vbWlkZGxld2FyZSc7XG5pbXBvcnQgeyBTZXJ2ZXIgfSBmcm9tICdzb2NrZXQuaW8nO1xuXG5leHBvcnQgY2xhc3MgU29ja2V0U2VydmljZSB7XG4gICAgcHVibGljIGlvOiBTZXJ2ZXIgfCB1bmRlZmluZWQ7XG5cbiAgICAvKipcbiAgICAgKiDlkK/liqggaW8g5pyN5Yqh5ZmoXG4gICAgICogQHBhcmFtIHNlcnZlciBodHRwIOacjeWKoeWZqFxuICAgICAqL1xuICAgIHN0YXJ0dXAoc2VydmVyOiBIVFRQU2VydmVyIHwgSFRUUFNTZXJ2ZXIpIHtcbiAgICAgICAgdGhpcy5pbyA9IG5ldyBTZXJ2ZXIoc2VydmVyKTtcbiAgICAgICAgdGhpcy5pby5vbignY29ubmVjdGlvbicsIChzb2NrZXQ6IGFueSkgPT4ge1xuICAgICAgICAgICAgY29uc29sZS5sb2coYHNvY2tldCAke3NvY2tldC5pZH0gY29ubmVjdGVkYCk7XG4gICAgICAgICAgICBtaWRkbGV3YXJlU2VydmljZS5taWRkbGV3YXJlU29ja2V0LmZvckVhY2goKG1pZGRsZXdhcmUpID0+IHtcbiAgICAgICAgICAgICAgICBtaWRkbGV3YXJlLmNvbm5lY3Rpb24oc29ja2V0KTtcbiAgICAgICAgICAgIH0pO1xuICAgICAgICAgICAgc29ja2V0Lm9uKCdkaXNjb25uZWN0JywgKCkgPT4ge1xuICAgICAgICAgICAgICAgIG1pZGRsZXdhcmVTZXJ2aWNlLm1pZGRsZXdhcmVTb2NrZXQuZm9yRWFjaCgobWlkZGxld2FyZSkgPT4ge1xuICAgICAgICAgICAgICAgICAgICBtaWRkbGV3YXJlLmRpc2Nvbm5lY3Qoc29ja2V0KTtcbiAgICAgICAgICAgICAgICB9KTtcbiAgICAgICAgICAgIH0pO1xuICAgICAgICB9KTtcbiAgICB9XG5cbiAgICAvKipcbiAgICAgKiDmlq3lvIDkuI7lrqLmiLfnq6/nmoTov57mjqVcbiAgICAgKi9cbiAgICBkaXNjb25uZWN0KCkge1xuICAgICAgICB0aGlzLmlvPy5kaXNjb25uZWN0U29ja2V0cygpO1xuICAgIH1cbn1cblxuZXhwb3J0IGNvbnN0IHNvY2tldFNlcnZpY2UgPSBuZXcgU29ja2V0U2VydmljZSgpO1xuIl19