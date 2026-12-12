import { useState } from 'react';
import {
  Alert,
  Badge,
  Button,
  Card,
  Combobox,
  DataTable,
  EmptyState,
  Field,
  Modal,
  PageHeader,
  PasswordField,
  TextArea,
} from '../../../../packages/ui/src';
export function Design() {
  const [v, setV] = useState(''),
    [open, setOpen] = useState(false);
  return (
    <main style={{ maxWidth: 1100, margin: 'auto', padding: 24 }} className="stack">
      <PageHeader
        eyebrow="TEA ASSIST / Estruturas"
        title="Biblioteca de componentes"
        description="Padrões partilhados · dados de demonstração"
      />
      <Card title="Botões e estados">
        <div className="inline" style={{ flexWrap: 'wrap' }}>
          <Button icon="plus">Principal</Button>
          <Button variant="secondary">Secundário</Button>
          <Button variant="ghost">Discreto</Button>
          <Button variant="danger">Eliminar</Button>
          <Button loading>A guardar…</Button>
          <Button disabled>Indisponível</Button>
          <Button onClick={() => setOpen(true)}>Abrir diálogo</Button>
        </div>
      </Card>
      <Card title="Campos e escolhas">
        <div className="form-grid">
          <Field
            label="Nome"
            placeholder="Escreva o nome completo"
            hint="Texto de ajuda persistente."
            icon="user"
          />
          <Combobox
            label="Perfil"
            value={v}
            onChange={setV}
            options={[
              { value: 'a', label: 'Cuidador' },
              { value: 'b', label: 'Profissional de saúde' },
            ]}
            hint="Pesquise uma opção."
          />
          <Field label="Campo com erro" error="Preencha o nome." />
          <PasswordField />
          <TextArea
            label="Observações"
            placeholder="Descreva uma situação"
            hint="Limite de 4 000 caracteres."
          />
        </div>
      </Card>
      <Card title="Mensagens">
        <div className="stack">
          <Alert>Mensagem informativa.</Alert>
          <Alert tone="error">Não foi possível guardar. Tente novamente.</Alert>
          <Alert tone="success">Alterações guardadas.</Alert>
        </div>
      </Card>
      <Card title="Tabela e cartões">
        <DataTable
          rows={[{ id: '1', nome: 'Criança fictícia' }]}
          columns={[
            { key: 'nome', label: 'Nome', render: (r) => r.nome },
            {
              key: 'estado',
              label: 'Estado',
              render: () => <Badge tone="rascunho">Rascunho</Badge>,
            },
          ]}
          pagination={{ page: 1, total: 1, size: 10, onPage: () => {}, onSize: () => {} }}
        />
      </Card>
      <Card>
        <EmptyState />
      </Card>
      <Modal open={open} onClose={() => setOpen(false)} title="Diálogo padronizado">
        <p>O foco fica dentro do diálogo e Escape permite fechar.</p>
        <div className="form-actions">
          <Button onClick={() => setOpen(false)}>Fechar</Button>
        </div>
      </Modal>
    </main>
  );
}
