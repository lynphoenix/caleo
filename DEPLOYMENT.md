# Caleo 部署指南

## 📋 目录

- [系统要求](#系统要求)
- [快速开始](#快速开始)
- [开发环境部署](#开发环境部署)
- [生产环境部署](#生产环境部署)
- [Docker部署](#docker部署)
- [环境变量配置](#环境变量配置)
- [数据库配置](#数据库配置)
- [故障排查](#故障排查)

---

## 系统要求

### 基础要求

- **Node.js**: >= 18.0.0
- **npm**: >= 8.0.0
- **内存**: 至少 2GB RAM
- **磁盘空间**: 至少 1GB 可用空间

### 可选组件

- **PostgreSQL**: 10+ (生产环境推荐)
- **Redis**: 6+ (可选，用于缓存)
- **Nginx**: 用于反向代理（生产环境）

---

## 快速开始

### 1. 克隆仓库

```bash
git clone https://github.com/lynphoenix/caleo.git
cd caleo
```

### 2. 安装依赖

```bash
npm install
```

### 3. 环境配置

```bash
# 复制环境变量模板
cp packages/backend/.env.example packages/backend/.env
cp packages/app/.env.example packages/app/.env
```

### 4. 数据库初始化

```bash
# 运行数据库迁移
npm run db:migrate

# （可选）填充示例数据
npm run db:seed
```

### 5. 启动开发服务器

```bash
npm run dev
```

访问应用：

- **前端**: http://localhost:8085
- **后端API**: http://localhost:3001
- **健康检查**: http://localhost:3001/health

---

## 开发环境部署

### 前端开发

```bash
# 启动前端开发服务器
npm run dev:frontend

# 或进入前端目录
cd packages/app
npm run dev
```

**特性：**

- 热重载（HMR）
- 即时错误提示
- 源码映射

### 后端开发

```bash
# 启动后端开发服务器
npm run dev:backend

# 或进入后端目录
cd packages/backend
npm run dev
```

**特性：**

- 自动重启（nodemon）
- TypeScript监视模式
- 详细日志输出

### 运行测试

```bash
# 运行所有测试
npm test

# 后端测试
npm run test:backend

# 前端测试
npm run test:frontend

# E2E测试
npm run test:e2e

# 测试覆盖率
npm run test:coverage
```

---

## 生产环境部署

### 1. 构建生产版本

```bash
# 构建所有包
npm run build

# 或分别构建
npm run build:backend
npm run build:frontend
```

### 2. 环境变量配置（生产）

编辑 `packages/backend/.env`:

```env
NODE_ENV=production
PORT=3001

# 数据库（使用PostgreSQL）
DATABASE_URL="postgresql://user:password@localhost:5432/caleo"

# JWT密钥（必须修改！）
JWT_SECRET=your-very-long-and-secure-secret-key-change-this

# CORS配置
CORS_ORIGIN=https://your-domain.com

# Redis（可选）
REDIS_HOST=localhost
REDIS_PORT=6379
REDIS_PASSWORD=your-redis-password
```

编辑 `packages/app/.env`:

```env
VITE_API_URL=https://api.your-domain.com
VITE_WS_URL=wss://api.your-domain.com
```

### 3. 数据库迁移

```bash
# 在生产环境运行迁移
NODE_ENV=production npm run db:migrate
```

### 4. 启动生产服务器

#### 使用 PM2（推荐）

```bash
# 安装 PM2
npm install -g pm2

# 启动后端
cd packages/backend
pm2 start dist/index.js --name caleo-backend

# 启动前端（使用serve）
npm install -g serve
cd packages/app
pm2 start "serve -s dist -l 8085" --name caleo-frontend

# 保存 PM2 配置
pm2 save
pm2 startup
```

#### 使用 systemd

创建 `/etc/systemd/system/caleo-backend.service`:

```ini
[Unit]
Description=Caleo Backend Service
After=network.target

[Service]
Type=simple
User=www-data
WorkingDirectory=/opt/caleo/packages/backend
ExecStart=/usr/bin/node dist/index.js
Restart=always
Environment=NODE_ENV=production

[Install]
WantedBy=multi-user.target
```

启动服务：

```bash
sudo systemctl enable caleo-backend
sudo systemctl start caleo-backend
sudo systemctl status caleo-backend
```

### 5. Nginx反向代理配置

创建 `/etc/nginx/sites-available/caleo`:

```nginx
# 后端API
server {
    listen 80;
    server_name api.your-domain.com;

    location / {
        proxy_pass http://localhost:3001;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_cache_bypass $http_upgrade;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
    }

    # WebSocket支持
    location /socket.io/ {
        proxy_pass http://localhost:3001;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection "upgrade";
        proxy_set_header Host $host;
        proxy_cache_bypass $http_upgrade;
    }
}

# 前端应用
server {
    listen 80;
    server_name your-domain.com;

    root /opt/caleo/packages/app/dist;
    index index.html;

    location / {
        try_files $uri $uri/ /index.html;
    }

    # 静态资源缓存
    location ~* \.(js|css|png|jpg|jpeg|gif|ico|svg)$ {
        expires 1y;
        add_header Cache-Control "public, immutable";
    }
}
```

启用配置：

```bash
sudo ln -s /etc/nginx/sites-available/caleo /etc/nginx/sites-enabled/
sudo nginx -t
sudo systemctl reload nginx
```

### 6. SSL证书配置（Let's Encrypt）

```bash
# 安装 Certbot
sudo apt-get install certbot python3-certbot-nginx

# 获取证书
sudo certbot --nginx -d your-domain.com -d api.your-domain.com

# 自动续期
sudo certbot renew --dry-run
```

---

## Docker部署

### 1. 使用Docker Compose（推荐）

创建 `docker-compose.yml`:

```yaml
version: '3.8'

services:
  postgres:
    image: postgres:14-alpine
    environment:
      POSTGRES_DB: caleo
      POSTGRES_USER: caleo
      POSTGRES_PASSWORD: ${DB_PASSWORD}
    volumes:
      - postgres_data:/var/lib/postgresql/data
    ports:
      - '5432:5432'
    healthcheck:
      test: ['CMD-SHELL', 'pg_isready -U caleo']
      interval: 10s
      timeout: 5s
      retries: 5

  redis:
    image: redis:7-alpine
    ports:
      - '6379:6379'
    volumes:
      - redis_data:/data
    command: redis-server --appendonly yes

  backend:
    build:
      context: .
      dockerfile: packages/backend/Dockerfile
    environment:
      NODE_ENV: production
      PORT: 3001
      DATABASE_URL: postgresql://caleo:${DB_PASSWORD}@postgres:5432/caleo
      REDIS_HOST: redis
      REDIS_PORT: 6379
      JWT_SECRET: ${JWT_SECRET}
    ports:
      - '3001:3001'
    depends_on:
      postgres:
        condition: service_healthy
      redis:
        condition: service_started
    restart: unless-stopped

  frontend:
    build:
      context: .
      dockerfile: packages/app/Dockerfile
      args:
        VITE_API_URL: ${VITE_API_URL}
        VITE_WS_URL: ${VITE_WS_URL}
    ports:
      - '8085:80'
    depends_on:
      - backend
    restart: unless-stopped

volumes:
  postgres_data:
  redis_data:
```

### 2. 创建 .env 文件

```env
DB_PASSWORD=your-secure-db-password
JWT_SECRET=your-jwt-secret-key
VITE_API_URL=http://localhost:3001
VITE_WS_URL=ws://localhost:3001
```

### 3. 启动服务

```bash
# 构建并启动所有服务
docker-compose up -d

# 查看日志
docker-compose logs -f

# 停止服务
docker-compose down

# 停止并删除数据
docker-compose down -v
```

### 4. 运行数据库迁移

```bash
docker-compose exec backend npm run db:migrate
```

---

## 环境变量配置

### 后端环境变量 (`packages/backend/.env`)

| 变量名           | 必需 | 默认值                  | 说明           |
| ---------------- | ---- | ----------------------- | -------------- |
| `NODE_ENV`       | 否   | `development`           | 运行环境       |
| `PORT`           | 否   | `3001`                  | 后端端口       |
| `DATABASE_URL`   | 是   | -                       | 数据库连接URL  |
| `JWT_SECRET`     | 是   | -                       | JWT签名密钥    |
| `JWT_EXPIRES_IN` | 否   | `7d`                    | Token过期时间  |
| `CORS_ORIGIN`    | 否   | `http://localhost:8085` | 允许的前端域名 |
| `REDIS_HOST`     | 否   | `localhost`             | Redis主机      |
| `REDIS_PORT`     | 否   | `6379`                  | Redis端口      |
| `REDIS_PASSWORD` | 否   | -                       | Redis密码      |
| `LOG_LEVEL`      | 否   | `info`                  | 日志级别       |

### 前端环境变量 (`packages/app/.env`)

| 变量名         | 必需 | 默认值                  | 说明          |
| -------------- | ---- | ----------------------- | ------------- |
| `VITE_API_URL` | 是   | `http://localhost:3001` | 后端API地址   |
| `VITE_WS_URL`  | 否   | 同API_URL               | WebSocket地址 |

---

## 数据库配置

### SQLite（开发环境）

默认使用SQLite，无需额外配置：

```env
DATABASE_URL="file:./dev.db"
```

### PostgreSQL（生产环境）

1. **安装PostgreSQL**:

```bash
# Ubuntu/Debian
sudo apt-get install postgresql postgresql-contrib

# macOS
brew install postgresql
```

2. **创建数据库**:

```bash
sudo -u postgres psql
```

```sql
CREATE DATABASE caleo;
CREATE USER caleo WITH PASSWORD 'your-password';
GRANT ALL PRIVILEGES ON DATABASE caleo TO caleo;
\q
```

3. **配置连接**:

```env
DATABASE_URL="postgresql://caleo:your-password@localhost:5432/caleo"
```

4. **运行迁移**:

```bash
npm run db:migrate
```

---

## 故障排查

### 问题：端口已被占用

```bash
# 查找占用端口的进程
lsof -i :3001
lsof -i :8085

# 终止进程
kill -9 <PID>
```

### 问题：数据库连接失败

1. 检查数据库是否运行：

```bash
# PostgreSQL
sudo systemctl status postgresql

# 测试连接
psql -U caleo -d caleo -h localhost
```

2. 检查防火墙设置
3. 验证 `DATABASE_URL` 配置

### 问题：CORS错误

确保 `packages/backend/.env` 中的 `CORS_ORIGIN` 包含前端域名：

```env
CORS_ORIGIN=http://localhost:8085,https://your-domain.com
```

### 问题：WebSocket连接失败

1. 检查Nginx配置是否支持WebSocket
2. 确保 `Upgrade` 和 `Connection` 头正确设置
3. 验证防火墙允许WebSocket连接

### 问题：构建失败

```bash
# 清理并重新安装依赖
rm -rf node_modules package-lock.json
npm install

# 清理构建缓存
npm run clean
npm run build
```

### 查看日志

```bash
# PM2日志
pm2 logs caleo-backend
pm2 logs caleo-frontend

# Systemd日志
sudo journalctl -u caleo-backend -f

# Docker日志
docker-compose logs -f backend
docker-compose logs -f frontend
```

---

## 性能优化建议

### 1. 启用Redis缓存

```env
REDIS_HOST=localhost
REDIS_PORT=6379
```

### 2. 配置数据库连接池

编辑 `packages/backend/src/config.ts`:

```typescript
datasources: {
  db: {
    url: process.env.DATABASE_URL,
    pool: {
      min: 2,
      max: 10
    }
  }
}
```

### 3. 启用Gzip压缩（Nginx）

```nginx
gzip on;
gzip_vary on;
gzip_min_length 1024;
gzip_types text/plain text/css text/xml text/javascript application/javascript application/json;
```

### 4. 配置CDN

将静态资源上传到CDN以提高加载速度。

---

## 监控和维护

### 健康检查

```bash
# 后端健康检查
curl http://localhost:3001/health

# 预期响应
{"status":"ok","timestamp":"2026-02-18T..."}
```

### 日志管理

建议使用日志管理工具：

- **ELK Stack** (Elasticsearch, Logstash, Kibana)
- **Grafana Loki**
- **CloudWatch** (AWS)

### 备份策略

1. **数据库备份**:

```bash
# PostgreSQL备份
pg_dump -U caleo caleo > backup_$(date +%Y%m%d).sql

# 恢复
psql -U caleo caleo < backup_20260218.sql
```

2. **自动备份脚本**:

```bash
#!/bin/bash
BACKUP_DIR="/backups/caleo"
DATE=$(date +%Y%m%d_%H%M%S)

mkdir -p $BACKUP_DIR
pg_dump -U caleo caleo | gzip > $BACKUP_DIR/caleo_$DATE.sql.gz

# 保留最近7天的备份
find $BACKUP_DIR -name "*.sql.gz" -mtime +7 -delete
```

3. **设置定时任务**:

```bash
# 添加到crontab
crontab -e

# 每天凌晨2点备份
0 2 * * * /path/to/backup-script.sh
```

---

## 安全建议

1. **修改默认密钥**: 永远不要使用默认的 `JWT_SECRET`
2. **使用HTTPS**: 生产环境必须使用SSL证书
3. **限制访问**: 使用防火墙限制数据库和Redis的访问
4. **定期更新**: 保持依赖包最新以修复安全漏洞
5. **日志审计**: 定期检查访问日志
6. **最小权限**: 数据库用户只授予必要的权限

---

## 更新部署

```bash
# 拉取最新代码
git pull origin master

# 安装新依赖
npm install

# 运行数据库迁移
npm run db:migrate

# 构建新版本
npm run build

# 重启服务（PM2）
pm2 restart caleo-backend
pm2 restart caleo-frontend

# 或重启服务（systemd）
sudo systemctl restart caleo-backend
```

---

## 支持和帮助

- **GitHub Issues**: https://github.com/lynphoenix/caleo/issues
- **文档**: 查看项目根目录的 README.md
- **测试**: 运行 `npm test` 验证部署

---

**部署版本**: v1.0.0
**最后更新**: 2026-02-18
