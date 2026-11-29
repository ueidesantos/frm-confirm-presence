# Na Brasa

## Prompt refinado

Crie um convite digital em português para meu churrasco de aniversário. No celular, o convidado deve conseguir confirmar presença informando o nome e o celular brasileiro com DDD. Registre a data e a hora da confirmação até os segundos, no horário de Brasília. Mostre a lista compartilhada de confirmados e o status de pagamento de cada pessoa.

Após a confirmação, permita anexar um comprovante privado. Ao recebê-lo, marque o convidado como pago e registre o horário do envio. A cada confirmação ou pagamento, prepare a lista completa para compartilhar no grupo do WhatsApp, com nome, horário da confirmação e situação do pagamento. Priorize poucos cliques e deixe uma assinatura discreta indicando que o convite foi feito com IA. Use dados reais conforme as confirmações chegarem.

## Executar

Com Node.js 24, execute `node server.mjs` e abra http://localhost:3000. Para disponibilizar o convite aos convidados, hospede o servidor com HTTPS, volume persistente em `DATA_DIR` (padrão: pasta data do projeto) e `COOKIE_SECURE=1`. A variável `PORT` define a porta.

O banco SQLite guarda a lista e os arquivos. O navegador reconhece a confirmação por um cookie privado. Para enviar o comprovante depois, volte no mesmo navegador e dispositivo. O status pago registra a entrega do comprovante. O botão WhatsApp abre a mensagem pronta para selecionar o grupo e enviar.
