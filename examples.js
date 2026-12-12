const policy = 'Returns are accepted within 30 days after purchase.\nShipping fees are not refundable.\nRefunds are processed within 5 business days.';
export const examples = [
  ['Mixed', policy, 'You can return items within 30 days of purchase. Shipping fees are refundable. We offer free pickup.', ['supported','contradicted','unsupported']],
  ['Supported', policy, 'Refunds are processed within 5 working days. Shipping fees are not refundable.', ['supported','supported']],
  ['Invented', policy, 'Refunds include a $10 bonus.', ['unsupported']],
  ['Wrong limit', 'The return window is 14 days.', 'The return window is 45 days.', ['contradicted']],
  ['Off topic', policy, 'Our store opens at noon.', ['unsupported']],
  ['Subtle change', policy, 'Refunds arrive within 5 business days.', ['unsupported']]
];
