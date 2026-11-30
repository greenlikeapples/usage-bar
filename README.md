# usage-bar

A Claude Code mod that shows your usage limit as one quiet line under the prompt:

```
████████████████████  40%   ↻ 5d 14h   ↗ 1.2%/h   ⊘ Wed 20:08
```

- **bar + %**: how much of the limit you've used (mid grey used, paler grey left)
- **↻ 5d 14h**: time until it resets
- **↗ 1.2%/h**: how fast you're using it
- **⊘ Wed 20:08**: when it runs out at your current pace (shown only if that's before the reset)

Everything is drawn in one quiet grey.
`/usage-bar help` lists the commands (styles, compact mode, sound, toasts).

## Install

At the prompt of a Claude Code session:

```
/plugin install usage-bar --marketplace greenlikeapples/usage-bar
```

Answer `y` to add the marketplace, then pick a scope. Or from a shell:

```
claude plugin install usage-bar --marketplace greenlikeapples/usage-bar
```

The face emoji is off by default; `/usage-bar face on` turns it on.

## Credit

A simplified fork of [usage-bars](https://github.com/pepperonas/usage-bars) by Martin Pfeffer, MIT licence (see `LICENSE`).
