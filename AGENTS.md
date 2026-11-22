# AGENTS.md — Development & Coding Agent Guidelines

Project: Confidential Legal Lateral Placement Platform (Legal Partner)

## Mandatory Git & GitHub Policy

NEVER execute git add, git commit, git push, git merge, or create a pull request automatically. Never publish or synchronize code changes to GitHub without explicit user authorization. Make code changes locally and wait for the user's approval before performing any Git operation that modifies the repository history or remote repository.

### Rules for Automated Environments & AI Agents:
1. **Local Modifications Only**: All code edits, file creations, and refactorings must remain strictly in the local working directory.
2. **No Automatic Commits or Pushes**: Never run `git commit`, `git push`, `git merge`, or attempt to modify remote branches or GitHub pull requests unless the user explicitly requests and authorizes it in the current turn.
3. **Verification**: Run local tests (`npm test`) or builds (`npm run build`) locally to ensure correctness, and report status to the user. Do not attach Git commit/push actions to the verification phase.
4. **Preserve User Control**: The user will review changes locally and execute Git operations manually or explicitly instruct the agent when ready.

## Mobile EAS Update Policy

Whenever mobile application code in `/mobile` is modified and verified (via `tsc` / tests), automatically publish the updates to the preview channel so installed APKs update over-the-air:
```powershell
Set-Location mobile; npx eas-cli update --channel preview --environment preview --message "<brief description of change>" --non-interactive
```
