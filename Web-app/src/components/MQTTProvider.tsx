'use client';

import { useEffect } from 'react';
import mqtt from 'mqtt';
import { useBMSStore } from '@/store/bmsStore';

const MQTT_BROKER = process.env.NEXT_PUBLIC_MQTT_BROKER || 'ws://localhost:9001';
const MQTT_TOPIC = process.env.NEXT_PUBLIC_MQTT_TOPIC || 'bms/telemetry';
const MQTT_USERNAME = process.env.NEXT_PUBLIC_MQTT_USERNAME || '';
const MQTT_PASSWORD = process.env.NEXT_PUBLIC_MQTT_PASSWORD || '';

export default function MQTTProvider({ children }: { children: React.ReactNode }) {
  const { updateData, setConnected } = useBMSStore();

  useEffect(() => {
    console.log(`Connecting to MQTT Broker at ${MQTT_BROKER}...`);
    const options: mqtt.IClientOptions = {};
    if (MQTT_USERNAME && MQTT_PASSWORD) {
      options.username = MQTT_USERNAME;
      options.password = MQTT_PASSWORD;
    }
    const client = mqtt.connect(MQTT_BROKER, options);

    client.on('connect', () => {
      console.log('Connected to MQTT Broker via WebSockets');
      setConnected(true);
      client.subscribe(MQTT_TOPIC);
    });

    client.on('message', (topic, message) => {
      if (topic === MQTT_TOPIC) {
        try {
          const payload = JSON.parse(message.toString());
          updateData(payload);
        } catch (error) {
          console.error('Failed to parse MQTT message', error);
        }
      }
    });

    client.on('close', () => {
      console.log('MQTT Connection closed');
      setConnected(false);
    });

    client.on('error', (err) => {
      console.error('MQTT Error:', err);
      setConnected(false);
      client.end();
    });

    return () => {
      client.end();
    };
  }, [updateData, setConnected]);

  return <>{children}</>;
}
