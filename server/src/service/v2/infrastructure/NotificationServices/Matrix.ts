import { IMonitor, INotificationChannel } from "../../../../db/v2/models/index.js";
import { IAlert, IMessageService } from "./IMessageService.js";
import got from "got";
import ApiError from "../../../../utils/ApiError.js";

const SERVICE_NAME = "MatrixServiceV2";
class MatrixService implements IMessageService {
	static SERVICE_NAME = SERVICE_NAME;
	constructor() {}

	private toMatrixPayload = (alert: IAlert) => {
		const statusColor = alert.status === "up" ? "#00ff00" : "#ff0000";
		return {
			msgtype: "m.text",
			body: `Monitor name: ${alert.name}\nStatus: ${alert.status}\nUrl: ${alert.url}`,
			format: "org.matrix.custom.html",
			formatted_body: `
				<p>
					<strong>Monitor name:</strong> ${alert.name}<br>
					<strong>Status:</strong> <font color="${statusColor}">${alert.status}</font><br>
					<strong>Url:</strong> ${alert.url}<br>
					<strong>Checked at:</strong> ${alert.checkTime ? alert.checkTime.toISOString() : "N/A"}<br>
					<strong>Alert time:</strong> ${alert.alertTime.toISOString()}
				</p>
			`,
		};
	};

	buildAlert = (monitor: IMonitor) => {
		const name = monitor?.name || "Unnamed monitor";
		const monitorStatus = monitor?.status || "unknown status";
		const url = monitor?.url || "no URL";
		const checkTime = monitor?.lastCheckedAt || null;
		const alertTime = new Date();
		return {
			name,
			url,
			status: monitorStatus,
			checkTime,
			alertTime,
		};
	};

	sendMessage = async (alert: IAlert, channel: INotificationChannel) => {
		const homeserverUrl = channel?.config?.homeserverUrl;
		const accessToken = channel?.config?.accessToken;
		const roomId = channel?.config?.roomId;

		if (!homeserverUrl || !accessToken || !roomId) {
			throw new ApiError("Matrix configuration is incomplete", 400);
		}

		const url = `${homeserverUrl}/_matrix/client/r0/rooms/${encodeURIComponent(roomId)}/send/m.room.message?access_token=${accessToken}`;
		try {
			const payload = this.toMatrixPayload(alert);
			await got.post(url, { json: payload });
		} catch (error) {
			console.warn("Failed to send Matrix message", error);
			return false;
		}

		return true;
	};

	testMessage = async () => {
		return true;
	};
}

export default MatrixService;
