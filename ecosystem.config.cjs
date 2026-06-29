module.exports = {
  apps: [
    {
      name: 'dompet-bitget',
      cwd: '/var/www/dompet.lelangu.my.id/backend',
      script: 'dist/main.js',
      instances: 1,
      autorestart: true,
      watch: false,
      max_memory_restart: '200M',
      env: {
        NODE_ENV: 'production',
        PORT: 3456,
      },
      // Log configuration
      log_type: 'json',
      log_date_format: 'YYYY-MM-DD HH:mm:ss',
      error_file: '/home/ubuntu/.pm2/logs/dompet-bitget-error.log',
      out_file: '/home/ubuntu/.pm2/logs/dompet-bitget-out.log',
      max_size: '10M',
      retain: 5,
    },
  ],
};
