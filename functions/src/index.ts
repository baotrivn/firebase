import { initializeApp } from "firebase-admin/app";
import { onRequest } from "firebase-functions/v2/https";
import { createApp } from "./app.js";

initializeApp();

const expressApp = createApp();

export const api = onRequest(
  {
    region: "asia-southeast1",
    memory: "512MiB",
    timeoutSeconds: 60,
  },
  expressApp
);
