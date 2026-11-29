# Na Brasa

## Prompt refinado

Crie um convite digital em português para meu churrasco de aniversário. No celular, o convidado deve conseguir confirmar presença informando apenas o nome. Registre a data e a hora da confirmação até os segundos, no horário de Brasília. Mostre a lista compartilhada de confirmados e o status de pagamento de cada pessoa.

Após a confirmação, ofereça o botão “Sinalizar pagamento”. Ao acioná-lo, marque o convidado como pago e registre o horário da sinalização. A cada confirmação ou pagamento, ofereça uma mensagem curta para compartilhar no WhatsApp com o link da lista atualizada. Priorize poucos cliques e deixe uma assinatura discreta indicando que o convite foi feito com IA. Use dados reais conforme as confirmações chegarem.

## Executar

Com Node.js 24, execute `node server.mjs` e abra http://localhost:3000. Para disponibilizar o convite aos convidados, hospede o servidor com HTTPS, volume persistente em `DATA_DIR` (padrão: pasta data do projeto) e `COOKIE_SECURE=1`. A variável `PORT` define a porta.

O SQLite guarda a lista, os horários e os comprovantes já enviados na versão anterior. O navegador reconhece a confirmação por um cookie privado. Para sinalizar o pagamento ou consultar seu próprio comprovante anterior, volte ao mesmo endereço no mesmo navegador e dispositivo. Para corrigir ou excluir os dados, fale com o organizador. O botão WhatsApp abre a mensagem pronta para selecionar o grupo e enviar.

## Área privada do organizador

Em produção, configure `ORGANIZER_KEY` com 32 bytes aleatórios codificados em hexadecimal e use HTTPS com `COOKIE_SECURE=1`. O link de entrada usa o formato `/organizador#CHAVE`. O navegador troca a chave por uma sessão de oito horas e remove o fragmento do endereço. Reabra o link original para iniciar outra sessão. As variáveis opcionais `ORGANIZER_KEY_ALEXANDRE` e `ORGANIZER_KEY_ALEXANDRE_GONCALVES` habilitam acessos próprios de consulta. Use uma chave aleatória diferente para cada pessoa. Remover ou trocar a chave de uma pessoa e aplicar a configuração invalida seu link e suas sessões. A área mostra os nomes, os horários, as imagens dos comprovantes e os PDFs para download.
