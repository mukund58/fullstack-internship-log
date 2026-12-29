import { createApp } from "./server.js";

const app = createApp("task.db");
const PORT = 3001;
app.listen(PORT, () => {
  console.log("Server is running on port", PORT);
});


