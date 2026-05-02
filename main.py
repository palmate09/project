from simulation.dashboard import print_dashboard
from simulation.engine import DataCenterSimulation


def main() -> None:
    simulation = DataCenterSimulation()
    report = simulation.run()
    print_dashboard(report)


if __name__ == "__main__":
    main()
