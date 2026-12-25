# Contributing to MindMesh

Thanks for considering a contribution.

## Before you start

- Read the project README and deployment guide.
- Check existing issues and pull requests to avoid duplicate work.
- For a substantial change, open an issue first to discuss the proposed approach.
- Never commit API keys, access tokens, private prompts, or personal data.

## Local development

1. Fork and clone the repository.
2. Install backend dependencies with `cd server && npm ci`.
3. Install frontend dependencies with `cd client && npm ci`.
4. Create local environment files from the supplied `.env.example` templates.
5. Run the backend with `node server.js` from `server/`.
6. Run the frontend with `npm run dev` from `client/`.

## Before opening a pull request

- Run backend tests: `cd server && npm test`.
- Build the frontend: `cd client && npm run build`.
- Keep changes focused and explain user-visible behavior changes.
- Update documentation when configuration, API behavior, or setup steps change.
- Include tests for new validation or backend behavior where practical.

## Pull request checklist

- [ ] The change has a clear purpose and scope.
- [ ] No secrets or private user data are included.
- [ ] Tests pass locally.
- [ ] Documentation is updated when needed.
- [ ] Breaking changes and deployment requirements are explained.

By contributing, you agree that your contributions are provided under the repository's MIT License.
