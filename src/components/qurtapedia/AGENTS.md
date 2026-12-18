## Image restoration
- Isolate AI restoration in the server-only banknote-restoration adapter using the Gateway SDK; the admin-authorized function owns access so hosting changes never expose credentials.
- Transmit only locally redacted context crops after explicit service consent, and composite only selected pixels back at original resolution; originals remain local and generated output requires review before storage.
