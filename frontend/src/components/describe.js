/** Such as "Red 2019 Honda Civic EX (ABC123)". */
const describe = (car) =>
  [car.color, car.year, car.make, car.model, car.trim, car.plate && `(${car.plate})`].filter(Boolean).join(' ')

export default describe
