import { defineConfig, loadEnv } from "vite";
import path from "path";
import createVitePlugins from "./vite/plugins";

const baseUrl = "http://localhost:8080"; // 后端接口

// https://vitejs.dev/config/
export default defineConfig(({ mode, command }) => {
  const env = loadEnv(mode, process.cwd());
  const { VITE_APP_ENV, VITE_HOME_PATH } = env;
  return {
    // 部署生产环境和开发环境下的URL。
    // 默认情况下，vite 会假设你的应用是被部署在一个域名的根路径上
    // 例如 https://www.ruoyi.vip/。如果应用被部署在一个子路径上，你就需要用这个选项指定这个子路径。例如，如果你的应用被部署在 https://www.ruoyi.vip/admin/，则设置 baseUrl 为 /admin/。
    base: VITE_APP_ENV === "production" ? VITE_HOME_PATH : "/",
    plugins: createVitePlugins(env, command === "build"),
    resolve: {
      // https://cn.vitejs.dev/config/#resolve-alias
      alias: {
        // 设置路径
        "~": path.resolve(__dirname, "./"),
        // 设置别名
        "@": path.resolve(__dirname, "./src"),
      },
      // https://cn.vitejs.dev/config/#resolve-extensions
      extensions: [".mjs", ".js", ".ts", ".jsx", ".tsx", ".json", ".vue"],
    },
    optimizeDeps: {
      include: ["@/./lib/vForm/designer.umd.js"], //此处路径必须跟main.js中import路径完全一致！
    },
    // 打包配置
    build: {
      // https://vite.dev/config/build-options.html
      sourcemap: command === "build" ? false : "inline",
      outDir: "dist",
      assetsDir: "assets",
      chunkSizeWarningLimit: 2000,
      rollupOptions: {
        output: {
          chunkFileNames: "static/js/[name]-[hash].js",
          entryFileNames: "static/js/[name]-[hash].js",
          assetFileNames: "static/[ext]/[name]-[hash].[ext]",
          // 保守的手动分包策略 - 避免循环依赖
          manualChunks: {
            // Vue生态系统 - 保持在一起避免循环依赖
            'vue-vendor': ['vue', 'vue-router', 'pinia'],
            // Element Plus UI库
            'element-vendor': ['element-plus', '@element-plus/icons-vue'],
            // 图表库独立
            'echarts-vendor': ['echarts'],
            // 工具库合并
            'utils-vendor': ['axios', 'js-cookie', 'nprogress', 'clipboard', 'file-saver', 'jsencrypt'],
            // 编辑器相关
            'editor-vendor': ['@vueup/vue-quill', 'js-beautify'],
            // 其他第三方库
            'libs-vendor': ['fuse.js', 'splitpanes', 'vue-cropper', 'vuedraggable']
          }
        },
      },
      commonjsOptions: {
        include: /node_modules|lib/, //这里记得把lib目录加进来，否则生产打包会报错！！
      },
    },
    // vite 相关配置
    server: {
      port: 80,
      host: true,
      open: true,
      allowedHosts: ['ajt-oa-test.ai-kaka.com'],
      proxy: {
        // https://cn.vitejs.dev/config/#server-proxy
        // "/dev-api": {
        //   target: baseUrl,
        //   changeOrigin: true,
        //   rewrite: (p) => p.replace(/^\/dev-api/, ""),
        // },
        // // springdoc proxy
        // "^/v3/api-docs/(.*)": {
        //   target: baseUrl,
        //   changeOrigin: true,
        // },
        '/api': {
          // 标识需要进行转换的请求的url
          //   target: 'http://192.168.8.227:7002',
          target: 'http://47.121.134.143:7002',
          changeOrigin: true, // 允许域名进行转换
          rewrite: (p) => p.replace(/^\/api/, ""),
        },
      },
    },
    css: {
      postcss: {
        plugins: [
          {
            postcssPlugin: "internal:charset-removal",
            AtRule: {
              charset: (atRule) => {
                if (atRule.name === "charset") {
                  atRule.remove();
                }
              },
            },
          },
        ],
      },
    },
  };
});
