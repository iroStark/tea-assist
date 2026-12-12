import { chromium } from '@playwright/test';
import { mkdir, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { config } from '../config/index';
import { encrypt, hash } from '../security/crypto';
import { classificationLabels, domains } from '../../../../packages/contracts/src';
const escape = (v: unknown) =>
  String(v ?? '').replace(
    /[&<>"']/g,
    (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!,
  );
const displayDate = (value: string) => {
  const d = new Date(value);
  return Number.isNaN(d.getTime())
    ? value
    : d.toLocaleDateString('pt-AO', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
        timeZone: 'Africa/Luanda',
      });
};
function evolutionHTML(assessments: any[]) {
  const versions = [
    ...new Set(
      assessments.map(
        (a) => `${a.versao_questionario} / ${a.versao_regras ?? a.versao_questionario}`,
      ),
    ),
  ];
  return (
    '<h2>Evolução das observações</h2>' +
    versions
      .map((version) => {
        const list = assessments.filter(
          (a) =>
            `${a.versao_questionario} / ${a.versao_regras ?? a.versao_questionario}` === version,
        );
        if (list.length < 2)
          return `<p>${escape(version)}: uma avaliação. São necessárias pelo menos duas avaliações comparáveis para representar evolução.</p>`;
        const lines = Object.keys(domains)
          .map((domain, i) => {
            const points = list.map((a, index) => {
              const p = a.pontuacoes[domain];
              if (!p?.maximo) return null;
              return `${35 + (index * 480) / (list.length - 1)},${155 - Math.max(0, Math.min(1, p.total / p.maximo)) * 130}`;
            });
            if (points.some((p) => p === null)) return '';
            return `<polyline points="${points.join(' ')}" fill="none" stroke="${['#0f766e', '#1d4ed8', '#9333ea', '#b45309'][i]}" stroke-width="2"/>`;
          })
          .join('');
        return `<section style="break-inside:avoid"><h3>${escape(version)}</h3><p class="small">A: verde · B: azul · C: violeta · D: castanho. Proporção da pontuação máxima, sem limiares diagnósticos. Itens contextuais não são representados.</p><svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 550 195" role="img" aria-label="Evolução das pontuações descritivas"><path d="M35 25V155H515" fill="none" stroke="#cbd5e1"/><text x="0" y="29" font-size="10">100%</text><text x="10" y="158" font-size="10">0%</text>${lines}<text x="35" y="185" font-size="10">1.ª avaliação</text><text x="435" y="185" font-size="10">${list.length}.ª avaliação</text></svg></section>`;
      })
      .join('')
  );
}
function exploratoryHTML(result: any) {
  const a = result.analise_exploratoria;
  if (!a) return '';
  const list = (items: string[]) =>
    `<ul>${items.map((i) => `<li>${escape(i)}</li>`).join('')}</ul>`;
  return `<p class="note">${escape(result.aviso)}</p><h3>Análise exploratória da IA</h3><p>${escape(a.sintese)}</p>
    <h3>Hipóteses a explorar, sem conclusão diagnóstica</h3>${a.hipoteses.map((h: any) => `<p>${escape(h.descricao)}<br>Respostas: ${escape(h.evidencias.join(', '))}<br>Limites: ${escape(h.limites)}</p>`).join('')}
    <h3>Prioridades</h3>${list(a.prioridades)}<h3>Avaliações anteriores</h3><p>${escape(a.comparacao_anterior)}</p>
    <h3>Questões para consulta</h3>${list(a.perguntas)}<p>Referências: ${escape(a.referencias.join(', '))}. Não validam este questionário.</p>`;
}
function professionalHTML(review: any) {
  return ['comparacao_ia', 'comparacao_sistema', 'avaliacao_propria', 'plano_acompanhamento']
    .map((key, i) =>
      review[key]
        ? `<p><strong>${['Comparação com a IA', 'Comparação com o sistema', 'Avaliação própria e anteriores', 'Síntese e plano'][i]}:</strong> ${escape(review[key])}</p>`
        : '',
    )
    .join('');
}
export function reportHTML(s: any) {
  return `<!doctype html><html lang="pt"><head><meta charset="utf-8"><style>@page{size:A4;margin:20mm}body{font-family:Arial,sans-serif;font-size:11px;line-height:1.6;color:#172b3a}h1{font-size:24px;color:#115e59;margin-bottom:4px}h2{font-size:17px;margin-top:24px}h3{font-size:12px;color:#115e59;margin-top:18px}p,li{overflow-wrap:anywhere}header{border-bottom:2px solid #115e59;padding-bottom:20px}section{margin-top:24px}h2,h3{break-after:avoid}table{width:100%;border-collapse:collapse}th,td{padding:8px;border:1px solid #dce4e9;text-align:left}thead{display:table-header-group}.note{padding:10px;background:#f0f7f5}.small{font-size:10px;color:#526473}</style></head><body><header><h1>TEA ASSIST</h1><p>Apoio ao diagnóstico e prognóstico infantil</p><p class="small">Relatório ${escape(s.id)} · ${escape(displayDate(s.data))} · Finalidade ${escape(s.finalidade)}</p></header><h2>${escape(s.crianca.nome)}</h2><p>Código ${escape(s.crianca.codigo)} · Emitido por ${escape(s.autor)}</p>${s.demo ? '<p class="note"><strong>DEMONSTRAÇÃO — Dados e resultados fictícios. Sem validade clínica.</strong></p>' : ''}${evolutionHTML(s.avaliacoes)}${s.avaliacoes
    .map(
      (a: any) =>
        `<section><h2>Avaliação de ${escape(displayDate(a.data))}</h2><p>Resultado das regras: <strong>${escape(classificationLabels[a.resultado.classificacao])}</strong><br>Confiança: ${escape(a.resultado.confianca)} · Questionário: ${escape(a.versao_questionario)}</p>${exploratoryHTML(a.resultado)}${
          s.finalidade === 'clinico'
            ? Object.entries(domains)
                .map(
                  ([d, t]) =>
                    `<h3>${escape(d)} · ${escape(t)}</h3><p>${escape(a.resultado.justificacao[d])}</p>`,
                )
                .join('')
            : ''
        }${a.resultado.resumo_regras ? `<h3>Apreciação registada</h3><p>Apoio A: ${escape(a.resultado.resumo_regras.apoio.A)} · Apoio B: ${escape(a.resultado.resumo_regras.apoio.B)}</p><p>${escape(a.resultado.resumo_regras.motivos.join(' '))}</p>` : ''}<h3>Perspectivas e limites do acompanhamento</h3><p>${escape(a.resultado.prognostico)}</p>${[
          [
            'Recomendações clínicas',
            s.finalidade === 'escolar' ? [] : a.resultado.recomendacoes_clinicas,
          ],
          ['Recomendações escolares', a.resultado.recomendacoes_escolares],
          ['Orientações familiares', a.resultado.orientacoes_familia],
        ]
          .map(([title, list]: any) =>
            list.length
              ? `<h3>${escape(title)}</h3><ul>${list.map((x: string) => `<li>${escape(x)}</li>`).join('')}</ul>`
              : '',
          )
          .join(
            '',
          )}<h3>Pontuações descritivas</h3><table><thead><tr><th>Domínio</th><th>Pontuação</th><th>Respondidos</th></tr></thead><tbody>${Object.entries(
          a.pontuacoes,
        )
          .map(
            ([d, p]: any) =>
              `<tr><td>${escape(d)}</td><td>${p.maximo ? escape(p.total) + ' / ' + escape(p.maximo) : 'Contextual'}</td><td>${escape(p.respondidos)}</td></tr>`,
          )
          .join(
            '',
          )}</tbody></table><h3>Revisão profissional</h3>${a.revisoes.length ? a.revisoes.map((r: any) => `<p>${escape(r.profissional)} · ${r.concordancia ? 'Concorda' : 'Discorda'} · ${escape(displayDate(r.data))}${s.finalidade === 'clinico' ? '<br>' + escape(r.observacao) + professionalHTML(r) : ''}</p>`).join('') : '<p>Ainda sem revisão profissional.</p>'}<p class="note">${escape(a.resultado.aviso)}</p></section>`,
    )
    .join(
      '',
    )}<footer><p class="small">As pontuações descrevem as respostas registadas. Comparações requerem o mesmo questionário e regras. A avaliação presencial por profissional especializado é indispensável.</p></footer></body></html>`;
}
export async function generatePDF(snapshot: any, id: string) {
  const browser = await chromium.launch({ headless: true });
  try {
    const page = await browser.newPage();
    await page.route('**/*', (route) => route.abort());
    await page.setContent(reportHTML(snapshot), { waitUntil: 'load' });
    const pdf = await page.pdf({
      format: 'A4',
      printBackground: true,
      displayHeaderFooter: true,
      headerTemplate: '<span></span>',
      footerTemplate:
        '<div style="font-size:9px;text-align:center;width:100%">TEA ASSIST · <span class="pageNumber"></span> / <span class="totalPages"></span></div>',
      margin: { top: '20mm', bottom: '20mm', left: '20mm', right: '20mm' },
    });
    await mkdir(config.STORAGE_DIR, { recursive: true, mode: 0o700 });
    const path = resolve(config.STORAGE_DIR, `${id}.enc`);
    await writeFile(path, JSON.stringify(encrypt(pdf.toString('base64'))), { mode: 0o600 });
    return { path, checksum: hash(pdf.toString('base64')) };
  } finally {
    await browser.close();
  }
}
