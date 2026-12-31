// For number fields that take whole numbers: a minus, a point or an e is not even written.
export function onlyDigits(event) {
  if (/\D/.test(event.data ?? "")) event.preventDefault();
}
