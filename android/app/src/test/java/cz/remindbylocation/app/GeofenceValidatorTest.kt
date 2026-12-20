package cz.remindbylocation.app

import cz.remindbylocation.app.alarm.AlarmIntentValidator
import cz.remindbylocation.app.data.GeofenceValidator
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Test

class GeofenceValidatorTest {
    @Test
    fun acceptsValidCoordinates() {
        assertNull(GeofenceValidator.validate("task-1", 50.0875, 14.4213, 150f))
    }

    @Test
    fun rejectsInvalidCoordinatesAndRadius() {
        assertEquals("Neplatná zeměpisná šířka", GeofenceValidator.validate("task-1", 120.0, 14.0, 150f))
        assertEquals("Neplatná zeměpisná délka", GeofenceValidator.validate("task-1", 50.0, 200.0, 150f))
        assertEquals("Poloměr musí být 100–500 m", GeofenceValidator.validate("task-1", 50.0, 14.0, 50f))
        assertEquals("Chybí googleTaskId", GeofenceValidator.validate(" ", 50.0, 14.0, 150f))
    }

    @Test
    fun rejectsForeignIntentExtras() {
        assertFalse(AlarmIntentValidator.isAllowed(null, false))
        assertFalse(AlarmIntentValidator.isAllowed("", false))
        assertFalse(AlarmIntentValidator.isAllowed("unknown", false))
        assertTrue(AlarmIntentValidator.isAllowed("test", false))
        assertTrue(AlarmIntentValidator.isAllowed("task-1", true))
    }
}
