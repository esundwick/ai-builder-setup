---
name: mail-setup
description: \"Configure and troubleshoot email connections.\"
version: 1.0.0
author: Hermes Agent
license: MIT
---

# Mail Setup

Use when configuring, connecting, or troubleshooting email accounts.

## Setup Procedure
1. Use `manage_connections` to check for supported hosted connectors (Gmail, Outlook, SendGrid).
2. If the provider is not a hosted connector, determine if it supports standard IMAP/SMTP.
3. For iCloud/Apple Mail, provide the specific App-Specific Password instructions.

## Pitfalls
- **iCloud/Apple Mail:** Always use an App-Specific Password because the standard Apple ID password is rejected by Apple for third-party app authentication.
- **Server Settings:**
  - IMAP: `imap.mail.me.com` (Port 993, SSL/TLS)
  - SMTP: `smtp.mail.me.com` (Port 587, TLS)
- **Generic IMAP Limits:** Do not attempt to connect an unsupported provider via `manage_connections`. If the slug is not found, explicitly state the limitation and provide the manual settings for the user to configure their own client.