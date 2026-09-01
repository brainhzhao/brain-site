#!/bin/bash
# Brain's Blog 后端服务管理脚本
DEPLOY_DIR="/root/soft/brain"
JAR_NAME="blog-backend.jar"
LOG_FILE="${DEPLOY_DIR}/logs/backend.log"

case "$1" in
  start)
    echo "Starting backend..."
    cd ${DEPLOY_DIR}/backend
    nohup java -jar ${JAR_NAME} \
      --spring.config.location=file:./application.yml \
      > ${LOG_FILE} 2>&1 &
    echo "Backend started, PID: $!"
    ;;
  stop)
    echo "Stopping backend..."
    pkill -f "${JAR_NAME}" || true
    sleep 2
    echo "Backend stopped."
    ;;
  restart)
    $0 stop
    $0 start
    ;;
  status)
    if pgrep -f "${JAR_NAME}" > /dev/null; then
      echo "Backend is running (PID: $(pgrep -f ${JAR_NAME}))"
    else
      echo "Backend is not running."
    fi
    ;;
  log)
    tail -f ${LOG_FILE}
    ;;
  *)
    echo "Usage: $0 {start|stop|restart|status|log}"
    exit 1
    ;;
esac
