# Nanoapp Pulumi example

- `POST /users` accepts `email` and `password` and returns the Cognito tokens with HTTP 200. When Cognito requires a new password, it returns HTTP 202 with `challenge: "NEW_PASSWORD_REQUIRED"`, `session`, `username` and `requiredAttributes`.
- `POST /users/change-password` completes the temporary password challenge. Send the `session` and `username` from login, a `newPassword`, and an `attributes` object with values for any names in `requiredAttributes`. The response returns the Cognito tokens with HTTP 200. If the session has expired, log in again to start a new challenge.
- `GET /products` and `PUT /products` use `doc.auth: "users"`. Send the access token in the `Authorization: Bearer <token>` header. The `users` module declares the pool and client under `apis.auth`.
- Each module declares its own environment variables and role permissions under `lambdas.variables` and `lambdas.polices` in `resources.ts`.
- The hourly routine calls `users/on-demand/compileUserInformation.ts` using the default `Event` mode. Use `invocationType: "RequestResponse"` when a caller needs a return value from an on-demand handler.

The Pulumi program exports `cdnUrl` and `usersClientId`. Use `cdnUrl` with the `/apis` prefix to reach the API. Run `pulumi stack output usersClientId` to retrieve the Cognito client ID. Run `nanoapp serve` and open `http://127.0.0.1:3001/apis` for local Swagger documentation; it shows the auth name under each protected operation.

The example domain is configured in `Pulumi.prod.yaml` under `nanoapp:domain`. To enable a custom domain for stage, set that key to the stage hostname in `Pulumi.stage.yaml`.

`release.json` is a list of changes. Each contributor can add an object with their own metadata and the Lambdas or frontends to publish or remove in the same deployment. See `templates/release.json` for an example with two contributors.
