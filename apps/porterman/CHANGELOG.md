# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

## [0.0.8] - 2026-12-16

### Fixed

- Porterman: Serve the documentation favicon and UI assets only under the configured mount path in Express and Minahasa, so the host app can serve its own favicon.

## [0.0.7] - 2026-12-15

### Fixed

- UI: Optional fields must empty on API Client

## [0.0.6] - 2026-12-15

### Fixed

- App version

## [0.0.5] - 2026-12-15

### Add

- Porterman: Add an opt-in Local Runner for the Minahasa and Express adapters to test the API on the configured loopback origin. Vite dev and preview use the same request handler.
- UI: Add webhook icon on every webhook endpoints
- UI: Make API Client response result height 100%

## [0.0.4] - 2026-12-15

### Add

- Initial `Porterman` project
