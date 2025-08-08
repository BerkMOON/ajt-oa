<template>
  <div class="app-container home">
    <shortcuts />
  </div>
</template>

<script setup name="Index">
import shortcuts from "@/components/Dashboard/Shortcuts";
console.log("VITE_APP_ENV=======", import.meta.env.VITE_APP_ENV);
console.log("VITE_APP_BASE_API=======", import.meta.env.VITE_APP_BASE_API);
console.log("BASE_URL=======", import.meta.env.BASE_URL);
console.log("VITE_HOME_PATH=======", import.meta.env.VITE_HOME_PATH);
</script>

<style scoped lang="scss">
.el-row {
  padding-top: 10px;
  padding-right: 10px;
  padding-left: 10px;
}

.el-col {
  padding-bottom: 10px;
}

.home {
  blockquote {
    padding: 10px 20px;
    margin: 0 0 20px;
    font-size: 17.5px;
    border-left: 5px solid #eee;
  }

  hr {
    margin-top: 20px;
    margin-bottom: 20px;
    border: 0;
    border-top: 1px solid #eee;
  }

  .col-item {
    margin-bottom: 20px;
  }

  .item {
    margin-top: 10px;
    margin-right: 10px;
  }

  ul {
    padding: 0;
    margin: 0;
  }

  font-family: "open sans",
  "Helvetica Neue",
  Helvetica,
  Arial,
  sans-serif;
  font-size: 13px;
  color: #676a6c;
  overflow-x: hidden;

  ul {
    list-style-type: none;
  }

  h4 {
    margin-top: 0px;
  }

  h2 {
    margin-top: 10px;
    font-size: 26px;
    font-weight: 100;
  }

  p {
    margin-top: 10px;

    b {
      font-weight: 700;
    }
  }

  .update-log {
    ol {
      display: block;
      list-style-type: decimal;
      margin-block-start: 1em;
      margin-block-end: 1em;
      margin-inline-start: 0;
      margin-inline-end: 0;
      padding-inline-start: 40px;
    }
  }
}
</style>
