// O que o laboratório oferece para montar o painel do Relógio. Sem gi://: usado pelo painel, pelas configurações e pelos testes.
import {grade} from './grade.js';

export const id = 'eltob-clock';
export const LARGURA = 872;         // miolo do painel, em px
export const BLOCOS = {
    hora: {nome: 'Hora', grupo: 'Tempo', larguras: [2, 4], alto: {2: 83, 4: 116}, amostra: ['texto', 'Horas, minutos e segundos']},
    calendario: {nome: 'Calendário', grupo: 'Tempo', larguras: [2], alto: 328, amostra: ['texto', 'O mês, com o dia de hoje marcado']},
    semana: {nome: 'Semana', grupo: 'Tempo', larguras: [4, 2], alto: 90, amostra: ['botoes', ['seg', 'ter', 'qua', 'qui', 'sex', 'sáb',
        'dom'], 0]},
    agenda: {nome: 'Agenda', grupo: 'Tempo', larguras: [2, 4], alto: 90, amostra: ['lista', [['Reunião', '15:00']]]},
    notificacoes: {nome: 'Notificações', grupo: 'Avisos', larguras: [2, 4], alto: 200,
        amostra: ['lista', [['Emuladores', 'agora'], ['Atualizações', 'agora']]]},
    clima: {nome: 'Clima', grupo: 'Avisos', larguras: [2, 4, 1], alto: {4: 160, 2: 160, 1: 120}, amostra: ['medida', '24°', .6]},
    timer: {nome: 'Timer', grupo: 'Contagem', larguras: [2, 4], alto: 96, amostra: ['botoes', ['5', '10', '15', '25', '60'], -1]},
    cronometro: {nome: 'Cronômetro', grupo: 'Contagem', larguras: [2, 4], alto: 96, amostra: ['botoes', ['Iniciar'], -1]},
    acoes: {nome: 'Atalhos', grupo: 'Outros', larguras: [4, 2], alto: 68, amostra: ['botoes', ['Copiar a hora', 'Ajustes'], -1]},
};
export const G = grade(BLOCOS, 4);
export const PRONTOS = [
    {nome: 'Padrão', itens: ['calendario:0:2', 'hora:2:2', 'notificacoes:2:2', 'timer:2:2', 'clima:0:2', 'cronometro:2:2', 'acoes:0:4']},
    {nome: 'Foco', itens: ['hora:0:4', 'timer:0:4', 'cronometro:0:4', 'agenda:0:4']},
    {nome: 'Agenda', itens: ['hora:0:4', 'semana:0:4', 'calendario:0:2', 'agenda:2:2', 'clima:2:2', 'notificacoes:2:2']},
];
/** A lista gravada, ou a padrão quando não sobrou nada que exista. */
export const layout = textos => {
    const l = G.le(textos);
    return l.length ? l : G.le(PRONTOS[0].itens);
};
