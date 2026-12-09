from headway.quality import Position, at_time, find_gaps, find_jumps


def point(vehicle, second, lat=42.278, lon=-83.748, route="4"):
    return Position(vehicle, route, lat, lon, 1_733_500_800 + second)


def test_silence_of_three_minutes_is_a_gap():
    positions = [point("a", 0), point("a", 30), point("a", 30 + 240, lat=42.29)]
    gaps = find_gaps(positions)
    assert len(gaps) == 1
    assert gaps[0].seconds == 240
    assert (gaps[0].start_lat, gaps[0].start_lon) == (42.278, -83.748)
    assert (gaps[0].end_lat, gaps[0].end_lon) == (42.29, -83.748)


def test_regular_reports_are_not_a_gap():
    positions = [point("a", second) for second in (0, 30, 60, 90)]
    assert find_gaps(positions) == []


def test_impossible_jump_is_flagged():
    positions = [point("b", 0, lon=-83.748), point("b", 30, lon=-83.828)]
    jumps = find_jumps(positions)
    assert len(jumps) == 1
    assert jumps[0].meters > 1000
    assert (jumps[0].from_lon, jumps[0].to_lon) == (-83.748, -83.828)


def test_a_normal_bus_step_is_not_a_jump():
    positions = [point("b", 0), point("b", 30, lat=42.280)]
    assert find_jumps(positions) == []


def test_replay_hides_a_vehicle_that_stopped_reporting():
    positions = [point("a", 0), point("a", 30), point("b", 0), point("b", 200)]
    visible = {item.vehicle_id for item in at_time(positions, 1_733_500_800 + 60)}
    assert visible == {"a"}
