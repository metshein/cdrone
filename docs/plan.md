# Plan

Ideas and decisions agreed so far. Each part gets its own branch, pull request and working session.
Page text is in Estonian, code and documentation in English.

## 0. Finish the current part

- [ ] Try the page with a real controller and drone: battery, short flight, Land, Stop.
- [ ] Run the program below with two drones, and again after restarting them. Are the numbers different and permanent?
- [ ] Merge pull request 1.
- [x] Ask Robolink about using the `codrone-edu` library (it states no licence). They agreed in a conversation in December 2026.
- [ ] Get the agreement in writing. Ask about resale and use of the name and pictures too.

```python
from codrone_edu.drone import *

drone = Drone()
drone.pair()
print("Address:", drone.get_address_data())   # time, drone, controller
print("CPU:", drone.get_cpu_id_data())        # time, drone, controller
print("Counts:", drone.get_count_data())      # time, flight time, takeoffs, landings, accidents
drone.close()
```

## 1. Publish a simple version

After Robolink has agreed to the use of the library. Try it in one real lesson. The user publishes the page.

## 2. 3D flight in the simulator

Built, see "The simulated flight" in the README. Compare it with a real drone when one is available.

- Our own model of the CoDrone EDU, made in code from photos. Robolink agreed to the use of the look in a
  conversation, so the written agreement must name the look, the name and the logo.
- A "Lend" tab in the side panel opens when a program is run in the simulator. The console stays available.
- A room with a floor grid, the drone, its shadow and its path. The camera can be turned and the drone put back to the start.
- The simulator calculates the position, so height and wall distance sensors give matching values.
- Three.js (MIT), loaded only when the 3D view is needed.
- The flight is approximate. Say so on the page.
- Later: obstacles and rings for exercises.

## 3. Front page

Built, except the drone's name (part 5) and the link to the lessons (part 4). Check with a real controller how
long the browser remembers the permission.

- The 3D drone is grey until the controller is connected. Then it becomes active and shows name, battery, flight time and counts.
- Choices: blocks, Python, lessons and exercises.
- Front page and editors are views of one page, so that the connection and the loaded Python are kept.
- Reconnect by itself after a reload, when the browser still allows the port. Test how long the permission lasts.
- Show a picture where 3D is too slow.

## 4. Lessons and exercises

Start with 5 to 10 exercises that can also be solved in the simulator, each with a button that opens it as a program.

## 5. Schools and statistics

- Needs a server and a database (PHP and MySQL, if the web host has them).
- A school has teachers, each with their own account. The site owner adds the schools at first.
- Only a signed-in teacher adds drones: connect the drone, press "Lisa droon", give it a name.
- Students do not sign in. The server recognises a drone by its number and saves its counts. Unknown drones are not saved.
- A drone belongs to one school at a time. That school must release it before another can add it.
- A teacher sees only their own school. The server checks this on every request.
- No student names or programs are stored. Teachers' e-mail addresses are personal data: privacy notice and account deletion are needed.
- The browser can send false counts, so the server checks and limits them. Use the statistics as an overview, not as proof.
- Flying must never depend on the server.

## 6. Later

- Drones for schools: a separate page with a request for a quote, after an agreement with Robolink or a reseller.
- Competitions and drone courses: drawings, rules, times. A judge enters the official times.
