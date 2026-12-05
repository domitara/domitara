---
title: Android App
description: Install the Android app, connect to your server, and see which features it supports.
---

The native Android app connects to your self-hosted Domitara server. It requires Android 8.0
(API 26) or later. Run the [server installation](./getting-started/installation.md) and complete
the first-run setup before signing in.

![Android dashboard](/img/mobile/dashboard.png)

## Installing the app

Download the signed Android APK from the [latest Domitara release](https://github.com/domitara/domitara/releases/latest).
Open it on your Android device to install the app, then [connect to your server](#connecting-to-your-server).

## Features

- Bottom navigation for **Dashboard**, **Items**, **Search**, **Locations**, and **Labels**,
  plus a menu drawer for home management, maintenance, electrical panels, and paint colors
- Browse, add, and edit items — including photos, notes, and custom fields — with live
  server-side search
- Browse locations and labels, and drill into either to see the items inside
- View reminders, recurring [maintenance schedules](./features/maintenance.md), and completed
  logs
- View and edit electrical panel breakers
- Manage home details, photos, documents, members, and paint assignments
- View [floor plans](./features/floor-plans.md#android) and their overlays
- Allow Android notifications to receive maintenance reminders

![Android maintenance screen](/img/mobile/maintenance.png)

## Feature parity with the web app

Use the web app to create a home, configure instance settings and notification destinations,
draw floor plan overlays, and generate or print [asset ID labels](./features/asset-ids.md).
Android can switch between existing homes. The Android Asset IDs screen is a placeholder for
QR scanning.

## Getting started (development)

### Prerequisites

- JDK 17 or 21
- Android SDK with platform 36 and build tools 36.0.0
- An emulator or an Android device
- A running Domitara API (see [Installation](./getting-started/installation.md))

The project lives at `apps/android/` and uses the Gradle wrapper, so you do not
need a system-wide Gradle install.

### Run locally

```bash
# From apps/android/ — build & install the debug app to a running emulator/device
./gradlew installDebug
```

Or from the repo root with [Task](https://taskfile.dev):

```bash
task dev:android
```

## Building a release

```bash
# From apps/android/
./gradlew assembleRelease
```

A signed release build additionally requires a keystore and signing config (not
committed). The `android-checks` GitHub Actions workflow runs `lint`, `test`,
and `assembleDebug` on every pull request that touches `apps/android/`.

## Connecting to your server

On first launch, enter your Domitara **Server URL**, email, and password. Use the server’s
HTTPS URL for production. For local development, use `http://10.0.2.2:8080` in the Android
emulator, or your development machine’s LAN address on a physical device.
