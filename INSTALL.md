# 📦 Package Installation Guide

## Install Dependencies

### Production Dependencies

```bash
npm install @nestjs/config @nestjs/jwt @nestjs/passport @nestjs/swagger bcrypt class-validator class-transformer cookie-parser midtrans-client passport passport-jwt pg qrcode
```

### Development Dependencies

```bash
npm install --save-dev @types/bcrypt @types/cookie-parser @types/passport-jwt @types/qrcode
```

---

## Package Details

| Package | Version | Description |
|---------|---------|-------------|
| `@nestjs/config` | ^3.x | Environment configuration |
| `@nestjs/jwt` | ^10.x | JWT authentication |
| `@nestjs/passport` | ^10.x | Passport integration |
| `@nestjs/swagger` | ^7.x | API documentation |
| `bcrypt` | ^5.x | Password hashing |
| `class-validator` | ^0.14.x | DTO validation |
| `class-transformer` | ^0.5.x | Data transformation |
| `cookie-parser` | ^1.x | Cookie parsing |
| `midtrans-client` | ^1.x | Midtrans payment gateway |
| `passport` | ^0.7.x | Authentication framework |
| `passport-jwt` | ^4.x | JWT strategy for Passport |
| `pg` | ^8.x | PostgreSQL driver |
| `qrcode` | ^1.x | QR Code generation |

### Dev Dependencies

| Package | Description |
|---------|-------------|
| `@types/bcrypt` | TypeScript types for bcrypt |
| `@types/cookie-parser` | TypeScript types for cookie-parser |
| `@types/passport-jwt` | TypeScript types for passport-jwt |
| `@types/qrcode` | TypeScript types for qrcode |

---

## After Installation

Once you've installed all packages, continue with:
1. Setup `.env` file (see `.env.example`)
2. Setup config module
3. Setup common utilities
