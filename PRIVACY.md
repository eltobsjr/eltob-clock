# Privacidade — Eltob Clock

O Eltob Clock roda dentro do GNOME Shell, na sua sessão, e é local.

## O que fica no seu computador

- Suas preferências (formato da hora, painel, widgets, opções de timer e clima), guardadas pelo GSettings.
- O estado do timer e do cronômetro, em `~/.local/state/eltob-clock/timer.json`, para atravessar o bloqueio de tela. Só horários e durações.

## Rede e localização

- **A extensão não faz chamadas de rede e não guarda a sua localização.**
- O clima vem do serviço de clima do próprio GNOME (libgweather). É o GNOME, e não esta extensão, que busca a previsão nos provedores da biblioteca, usando o local do seu clima.
- Com "localização automática" ligada nas preferências (vem desligada: o clima fica na cidade que você escolheu), a extensão liga a opção de localização automática do clima do GNOME (`org.gnome.shell.weather automatic-location`), que usa o GeoClue. Ela só funciona com Serviços de localização ativos em Configurações, Privacidade. Desligue a opção para a extensão não mexer nessa configuração.
- Sem o bloco de clima no painel e sem o widget de clima, a extensão não lê dados de clima.

## O que a extensão não faz

- Sem telemetria, análise, relatório de falhas, contas ou sincronização na nuvem.
- Sem acesso a arquivos, contatos ou outros aplicativos além do relógio, das notificações e da agenda que o próprio GNOME já mostra.

## Terceiros

As preferências têm links para o repositório e para o projeto original; só abrem quando você clica.

## Dúvidas

Abra uma issue em [github.com/eltobsjr/eltob-clock/issues](https://github.com/eltobsjr/eltob-clock/issues).
