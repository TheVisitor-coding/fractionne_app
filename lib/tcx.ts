import type { IntervalGpsData, SessionConfig, Phase } from '@/types/session';

function intensityForPhase(phase: Phase): 'Active' | 'Resting' {
  return phase === 'effort' ? 'Active' : 'Resting';
}

function trackpointXml(point: {
  timestamp: number;
  lat: number;
  lng: number;
  altitude: number | null;
}): string {
  const alt =
    point.altitude !== null
      ? `\n            <AltitudeMeters>${point.altitude}</AltitudeMeters>`
      : '';
  return `          <Trackpoint>
            <Time>${new Date(point.timestamp).toISOString()}</Time>
            <Position>
              <LatitudeDegrees>${point.lat}</LatitudeDegrees>
              <LongitudeDegrees>${point.lng}</LongitudeDegrees>
            </Position>${alt}
          </Trackpoint>`;
}

function lapXml(interval: IntervalGpsData): string {
  const firstPoint = interval.points[0];
  const startTime = firstPoint
    ? new Date(firstPoint.timestamp).toISOString()
    : new Date().toISOString();

  const trackpoints = interval.points.map(trackpointXml).join('\n');

  return `      <Lap StartTime="${startTime}">
        <TotalTimeSeconds>${interval.durationSeconds.toFixed(1)}</TotalTimeSeconds>
        <DistanceMeters>${interval.distanceMeters.toFixed(1)}</DistanceMeters>
        <Intensity>${intensityForPhase(interval.phase)}</Intensity>
        <TriggerMethod>Manual</TriggerMethod>
        <Track>
${trackpoints}
        </Track>
      </Lap>`;
}

export function generateTcx(
  intervals: IntervalGpsData[],
  _config: SessionConfig,
): string {
  // Filtrer les intervals sans points GPS
  const withPoints = intervals.filter((i) => i.points.length > 0);
  if (withPoints.length === 0) return '';

  const firstInterval = withPoints[0]!;
  const firstGpsPoint = firstInterval.points[0]!;
  const startTimeISO = new Date(firstGpsPoint.timestamp).toISOString();

  const laps = withPoints.map(lapXml).join('\n');

  return `<?xml version="1.0" encoding="UTF-8"?>
<TrainingCenterDatabase
  xmlns="http://www.garmin.com/xmlschemas/TrainingCenterDatabase/v2"
  xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"
  xsi:schemaLocation="http://www.garmin.com/xmlschemas/TrainingCenterDatabase/v2
    http://www.garmin.com/xmlschemas/TrainingCenterDatabasev2.xsd">
  <Activities>
    <Activity Sport="Running">
      <Id>${startTimeISO}</Id>
${laps}
      <Creator xsi:type="Device_t">
        <Name>Fract Interval Timer</Name>
      </Creator>
    </Activity>
  </Activities>
</TrainingCenterDatabase>`;
}
