function isArrayIndex(segment) {
  return /^\d+$/.test(segment);
}

export function getValueAtPath(source, path) {
  if (!path) {
    return source;
  }

  return String(path)
    .split(".")
    .reduce((currentValue, segment) => {
      if (currentValue == null) {
        return undefined;
      }

      return currentValue[segment];
    }, source);
}

export function setValueAtPath(source, path, value) {
  const segments = String(path).split(".");

  function assign(currentValue, index) {
    const segment = segments[index];
    const isLeaf = index === segments.length - 1;
    const nextSegment = segments[index + 1];
    const baseValue =
      currentValue == null
        ? isArrayIndex(segment)
          ? []
          : {}
        : currentValue;
    const clone = Array.isArray(baseValue) ? [...baseValue] : { ...baseValue };

    if (isLeaf) {
      clone[segment] = value;
      return clone;
    }

    clone[segment] = assign(
      baseValue[segment],
      index + 1,
      isArrayIndex(nextSegment) ? [] : {}
    );

    return clone;
  }

  return assign(source, 0);
}
