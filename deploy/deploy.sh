#!/bin/bash
# ========================================
# Brain's Blog 部署脚本
# 部署目录: /root/own
# ========================================

set -e

DEPLOY_DIR="/root/own"
PROJECT_DIR="$(cd "$(dirname "$0")/.." && pwd)"

echo "=========================================="
echo "  Brain's Blog 部署脚本"
echo "=========================================="

# 1. 创建部署目录结构
echo ""
echo "[1/6] 创建部署目录..."
mkdir -p ${DEPLOY_DIR}/front
mkdir -p ${DEPLOY_DIR}/backend
mkdir -p ${DEPLOY_DIR}/logs
mkdir -p ${DEPLOY_DIR}/conf

# 2. 初始化数据库
echo "[2/6] 初始化数据库..."
echo "请确保 MySQL 已启动，然后执行以下命令初始化数据库："
echo "  mysql -u root -p < ${PROJECT_DIR}/backend/src/main/resources/schema.sql"
echo ""
read -p "数据库是否已初始化? (y/n): " db_ready
if [ "$db_ready" != "y" ]; then
    echo "请先初始化数据库后再运行此脚本"
    exit 1
fi

# 3. 复制前端文件
echo "[3/6] 部署前端文件..."
cp -r ${PROJECT_DIR}/front/dist/* ${DEPLOY_DIR}/front/dist/ 2>/dev/null || \
cp -r ${PROJECT_DIR}/front/dist ${DEPLOY_DIR}/front/

echo "  前端文件已部署到 ${DEPLOY_DIR}/front/dist"

# 4. 复制后端 JAR
echo "[4/6] 部署后端文件..."
cp ${PROJECT_DIR}/backend/target/blog-backend.jar ${DEPLOY_DIR}/backend/
cp ${PROJECT_DIR}/backend/src/main/resources/application.yml ${DEPLOY_DIR}/backend/

echo "  后端JAR已部署到 ${DEPLOY_DIR}/backend/"

# 5. 复制 Nginx 配置
echo "[5/6] 配置 Nginx..."
cp ${PROJECT_DIR}/deploy/nginx.conf ${DEPLOY_DIR}/conf/blog-nginx.conf

# 创建软链接到 Nginx 配置目录
if [ -d "/etc/nginx/conf.d" ]; then
    sudo ln -sf ${DEPLOY_DIR}/conf/blog-nginx.conf /etc/nginx/conf.d/blog.conf
    echo "  Nginx 配置已链接到 /etc/nginx/conf.d/blog.conf"
elif [ -d "/etc/nginx/sites-available" ]; then
    sudo ln -sf ${DEPLOY_DIR}/conf/blog-nginx.conf /etc/nginx/sites-available/blog.conf
    sudo ln -sf /etc/nginx/sites-available/blog.conf /etc/nginx/sites-enabled/blog.conf
    echo "  Nginx 配置已链接到 /etc/nginx/sites-enabled/"
fi

# 6. 启动服务
echo "[6/6] 启动服务..."

# 停止旧的后端进程
if pgrep -f "blog-backend.jar" > /dev/null; then
    echo "  停止旧的后端进程..."
    pkill -f "blog-backend.jar" || true
    sleep 2
fi

# 启动后端
echo "  启动后端服务..."
cd ${DEPLOY_DIR}/backend
nohup java -jar blog-backend.jar \
    --spring.config.location=file:./application.yml \
    > ${DEPLOY_DIR}/logs/backend.log 2>&1 &

echo "  后端 PID: $!"

# 重载 Nginx
echo "  重载 Nginx..."
sudo nginx -t && sudo nginx -s reload

echo ""
echo "=========================================="
echo "  部署完成!"
echo "=========================================="
echo ""
echo "  访问地址: http://localhost"
echo "  后端 API: http://localhost/api"
echo "  部署目录: ${DEPLOY_DIR}"
echo ""
echo "  日志文件:"
echo "    后端: ${DEPLOY_DIR}/logs/backend.log"
echo "    Nginx: ${DEPLOY_DIR}/logs/nginx_access.log"
echo ""
echo "  管理命令:"
echo "    查看后端日志: tail -f ${DEPLOY_DIR}/logs/backend.log"
echo "    重启后端: pkill -f blog-backend.jar && cd ${DEPLOY_DIR}/backend && nohup java -jar blog-backend.jar --spring.config.location=file:./application.yml > ${DEPLOY_DIR}/logs/backend.log 2>&1 &"
echo "    重载Nginx: sudo nginx -s reload"
echo "=========================================="
