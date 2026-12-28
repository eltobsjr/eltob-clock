# Como contribuir

Relatos de erro, ideias e pull requests são bem-vindos. Falha de segurança: veja [SECURITY.md](SECURITY.md) em vez de abrir uma issue.

```bash
for t in tools/tests/*.test.mjs; do node $t; done    # testes da lógica
./tools/build.sh && ./tools/validate.sh              # gera e confere o zip
npx -y eslint@9 .                                    # lint
gnome-extensions install --force dist/eltob-clock@eltobsjr.gmail.com.v*.shell-extension.zip
```

O GNOME guarda o código em memória: saia e entre na sessão para carregar a versão nova. As configurações rodam à parte e mudam na hora
(`gnome-extensions prefs eltob-clock@eltobsjr.gmail.com`). O que há em `src/` está no [README](README.md#desenvolver).

- Nunca inclua `schemas/gschemas.compiled` no zip.
- Ao mudar o `version-name`, acrescente a versão no `CHANGELOG.md`.
- Os arquivos comuns às extensões Eltob (lista no README) são cópias: conte na issue o que precisa mudar.
