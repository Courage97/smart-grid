import json
import asyncio
import logging
from channels.generic.websocket import AsyncWebsocketConsumer
from .services.grid_generator import generate_grid_reading
from .services.anomaly_detector import detect_anomaly
from .services.supabase_writer import write_reading, write_alert
from .views import add_reading_to_store

logger = logging.getLogger(__name__)


class GridConsumer(AsyncWebsocketConsumer):

    async def connect(self):
        """Client connects — join the grid group and start streaming."""
        await self.channel_layer.group_add("grid_updates", self.channel_name)
        await self.accept()
        logger.info(f"[WS] Client connected: {self.channel_name}")

        await self.send(text_data=json.dumps({
            "type": "connection_established",
            "message": "Connected to Smart Grid WebSocket"
        }))

        self.streaming = True
        asyncio.ensure_future(self.stream_grid_data())

    async def disconnect(self, close_code):
        """Client disconnects — leave the grid group."""
        self.streaming = False
        await self.channel_layer.group_discard("grid_updates", self.channel_name)
        logger.info(f"[WS] Client disconnected: {self.channel_name} (code: {close_code})")

    async def receive(self, text_data):
        """Handle messages from client."""
        try:
            data = json.loads(text_data)
            if data.get("type") == "ping":
                await self.send(text_data=json.dumps({"type": "pong"}))
        except Exception as e:
            logger.error(f"[WS] Error receiving message: {e}")

    async def stream_grid_data(self):
        """
        Continuously generate and stream grid readings.
        Writes to Supabase asynchronously without blocking the stream.
        """
        while self.streaming:
            try:
                # Generate reading + detect anomalies
                reading = generate_grid_reading()
                alerts = detect_anomaly(reading)

                # Update in-memory store
                add_reading_to_store(reading, alerts)

                # Write to Supabase (in background — non-blocking)
                asyncio.ensure_future(
                    asyncio.get_event_loop().run_in_executor(
                        None, write_reading, reading
                    )
                )

                # Send reading to client
                await self.send(text_data=json.dumps({
                    "type": "grid_reading",
                    "data": reading
                }))

                # Handle alerts
                if alerts:
                    for alert in alerts:
                        # Write alert to Supabase (non-blocking)
                        asyncio.ensure_future(
                            asyncio.get_event_loop().run_in_executor(
                                None, write_alert, alert
                            )
                        )

                        # Send alert to client immediately
                        await self.send(text_data=json.dumps({
                            "type": "alert",
                            "data": alert
                        }))

                        logger.warning(
                            f"[WS ALERT] [{alert['severity']}] {alert['message']}"
                        )

                await asyncio.sleep(2)

            except Exception as e:
                logger.error(f"[WS] Stream error: {e}")
                break

    async def grid_message(self, event):
        """Handler for group broadcast messages."""
        await self.send(text_data=json.dumps(event["data"]))