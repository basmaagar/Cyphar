// Fonction utilitaire pour extraire une valeur numérique d'un objet ou nombre
export const getNumericValue = (value) => {
  if (typeof value === 'number') {
    return value;
  }
  
  if (typeof value === 'object' && value !== null) {
    return value.low || value.high || 0;
  }
  
  return 0;
};

// Fonction pour formater la valeur d'affichage
export const formatDisplayValue = (value, suffix = '') => {
  const numericValue = getNumericValue(value);
  return `${numericValue}${suffix}`;
};
