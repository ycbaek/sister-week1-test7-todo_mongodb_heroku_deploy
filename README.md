# Todo

A small to-do site with an Express server and a MongoDB database. The page lets you add a task, edit its text, and delete it.

## Run locally

Node.js 20 or newer is required.

1. Install dependencies:

   ```bash
   npm install
   ```

2. Create a `.env` file in this folder:

   ```
   MONGODB_URI=mongodb+srv://<user>:<password>@<cluster>/<database>
   ```

   `.env` is listed in `.gitignore` and should not be committed.

3. Start the server:

   ```bash
   npm start
   ```

4. Open http://127.0.0.1:5000

## API

| Method | Path | Body | Purpose |
| --- | --- | --- | --- |
| `GET` | `/todos` | | List tasks |
| `POST` | `/todos` | `{ "text": "Buy milk" }` | Add a task |
| `PATCH` | `/todos/:id` | `{ "text": "Buy oat milk" }` or `{ "done": true }` | Edit a task |
| `DELETE` | `/todos/:id` | | Delete a task |

The live task list is https://todo-mongodb-heroku-deploy-6c2aec743af7.herokuapp.com/todos

## Deploy on Heroku

The `Procfile` starts the app with `node index.js`. Heroku sets `PORT`, and the server listens on `0.0.0.0` when that variable is present.

Set the database connection on the Heroku app. Use the same value as `MONGODB_URI` in `.env`:

```bash
heroku config:set MONGODB_URI="mongodb+srv://<user>:<password>@<cluster>/<database>"
```

In MongoDB Atlas, allow access from anywhere (`0.0.0.0/0`). A Heroku dyno does not keep one fixed IP address.
