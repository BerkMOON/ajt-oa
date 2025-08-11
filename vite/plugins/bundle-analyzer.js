import { visualizer } from 'rollup-plugin-visualizer'

export default function createBundleAnalyzer(isBuild) {
  if (!isBuild) return []
  
  return [
    visualizer({
      filename: 'dist/stats.html',
      open: false,
      gzipSize: true,
      brotliSize: true
    })
  ]
}