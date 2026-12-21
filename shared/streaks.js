export const UAV_KILLS=3,AIR_KILLS=5,DOG_KILLS=7
export const UAV_DURATION=60000,SCAN_PERIOD=5000,ECHO_DURATION=2000
// Plaza Mayor covers about 779 m² in the map data. A 16 m circle covers 804 m².
export const AIR_DELAY=5000,AIR_RADIUS=16,DOG_DURATION=30000

export function inStrike(p,strike){
 return (p.x-strike.x)**2+(p.z-strike.z)**2<=AIR_RADIUS**2
}
