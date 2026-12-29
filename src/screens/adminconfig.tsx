
import { toast } from "react-toastify";
import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { FaShieldAlt, FaLock } from 'react-icons/fa';
import { api } from '../service/api';
import { getStates, type StateOption } from '../service/pricingService';

interface AgeSettings {
  registrationMinAge: number;
  requestorBookingMinAge: number;
  selfCareMinAge: number;
  maxCareHoursPerWeek: number;
  allowedStates: (StateOption | string)[];
}

const DEFAULT_SETTINGS: AgeSettings = {
  registrationMinAge: 18,
  requestorBookingMinAge: 18,
  selfCareMinAge: 55,
  maxCareHoursPerWeek: 56,
  allowedStates: [],
};

const Adminconfigscreen: React.FC = () => {
  const navigate = useNavigate();

  const [settings, setSettings] = useState<AgeSettings>(DEFAULT_SETTINGS);

  const [states, setStates] = useState<StateOption[]>([]);
  const [selectedStateIds, setSelectedStateIds] = useState<string[]>([]);
  const [stateSearch, setStateSearch] = useState('');

  const [loading, setLoading] = useState(true);
  const [statesLoading, setStatesLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [resetting, setResetting] = useState(false);

  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  // Extract State IDs from populated or unpopulated response
  const getStateIds = (
    allowedStates: (StateOption | string)[] = []
  ): string[] => {
    return allowedStates
      .map(state =>
        typeof state === 'string' ? state : state?._id
      )
      .filter((id): id is string => Boolean(id));
  };

  // Fetch states using existing State API service
  const fetchStates = async () => {
    try {
      setStatesLoading(true);

      const response = await getStates();

      setStates(response || []);
    } catch (err) {
      console.error('Failed to fetch states:', err);

      toast.error(
        err instanceof Error
          ? err.message
          : 'Unable to load states.'
      );
    } finally {
      setStatesLoading(false);
    }
  };

  // Load age settings from backend
  const fetchSettings = async () => {
    try {
      setLoading(true);
      setError('');

      const response = await api.get<AgeSettings>('/age');

      const allowedStates = response.allowedStates || [];

      setSettings({
        registrationMinAge: Number(response.registrationMinAge ?? 18),
        requestorBookingMinAge: Number(response.requestorBookingMinAge ?? 18),
        selfCareMinAge: Number(response.selfCareMinAge ?? 55),
        maxCareHoursPerWeek: Number(response.maxCareHoursPerWeek ?? 56),
        allowedStates,
      });

      setSelectedStateIds(getStateIds(allowedStates));
    } catch (err) {
      console.error('Failed to fetch age settings:', err);

      toast.error(
        err instanceof Error
          ? err.message
          : 'Unable to load age settings.'
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchStates();
    fetchSettings();
  }, []);

  // Handle age field changes
  const handleChange = (
    field: keyof Omit<AgeSettings, 'allowedStates'>,
    value: string
  ) => {
    setSettings(prev => ({
      ...prev,
      [field]: value === '' ? 0 : Number(value),
    }));

    setMessage('');
    setError('');
  };

  // Select / deselect individual state
  const handleStateToggle = (stateId: string) => {
    setSelectedStateIds(prev =>
      prev.includes(stateId)
        ? prev.filter(id => id !== stateId)
        : [...prev, stateId]
    );

    setMessage('');
    setError('');
  };

  // Search states
  const filteredStates = states.filter(state => {
    const search = stateSearch.toLowerCase().trim();

    return (
      state.name.toLowerCase().includes(search) ||
      (state.code || '').toLowerCase().includes(search)
    );
  });

  // Select / deselect all filtered states
  const allFilteredSelected =
    filteredStates.length > 0 &&
    filteredStates.every(state =>
      selectedStateIds.includes(state._id)
    );

  const handleSelectAllStates = () => {
    const filteredIds = filteredStates.map(state => state._id);

    setSelectedStateIds(prev => {
      if (allFilteredSelected) {
        return prev.filter(id => !filteredIds.includes(id));
      }

      return [...new Set([...prev, ...filteredIds])];
    });

    setMessage('');
    setError('');
  };

  // Save settings
  const handleSave = async () => {
    if (
      !Number.isInteger(settings.registrationMinAge) ||
      settings.registrationMinAge < 1 ||
      settings.registrationMinAge > 120 ||

      !Number.isInteger(settings.requestorBookingMinAge) ||
      settings.requestorBookingMinAge < 1 ||
      settings.requestorBookingMinAge > 120 ||

      !Number.isInteger(settings.selfCareMinAge) ||
      settings.selfCareMinAge < 1 ||
      settings.selfCareMinAge > 120 ||

      !Number.isInteger(settings.maxCareHoursPerWeek) ||
      settings.maxCareHoursPerWeek < 1 ||
      settings.maxCareHoursPerWeek > 168
    ) {
      setError(
        'Please enter valid age values (1–120) and care hours (1–168).'
      );
      setMessage('');
      return;
    }

    try {
      setSaving(true);
      setError('');
      setMessage('');

      const payload = {
        registrationMinAge: settings.registrationMinAge,
        requestorBookingMinAge: settings.requestorBookingMinAge,
        selfCareMinAge: settings.selfCareMinAge,
        maxCareHoursPerWeek: settings.maxCareHoursPerWeek,
        allowedStates: selectedStateIds,
      };

      const response = await api.put<AgeSettings>(
        '/age',
        payload
      );

      const allowedStates = response.allowedStates || [];

      setSettings({
        registrationMinAge: Number(response.registrationMinAge ?? 18),
        requestorBookingMinAge: Number(response.requestorBookingMinAge ?? 18),
        selfCareMinAge: Number(response.selfCareMinAge ?? 55),
        maxCareHoursPerWeek: Number(response.maxCareHoursPerWeek ?? 56),
        allowedStates,
      });

      setSelectedStateIds(getStateIds(allowedStates));

      toast.success('Age settings saved successfully.');
    } catch (err) {
      console.error('Failed to save age settings:', err);

      toast.error(
        err instanceof Error
          ? err.message
          : 'Unable to save age settings.'
      );
    } finally {
      setSaving(false);
    }
  };

  // Reset settings to backend defaults
  const handleReset = async () => {
    try {
      setResetting(true);
      setError('');
      setMessage('');

      const response = await api.delete<AgeSettings>('/age');

      const allowedStates = response.allowedStates || [];

      setSettings({
        registrationMinAge: Number(response.registrationMinAge ?? 18),
        requestorBookingMinAge: Number(response.requestorBookingMinAge ?? 18),
        selfCareMinAge: Number(response.selfCareMinAge ?? 55),
        maxCareHoursPerWeek: Number(response.maxCareHoursPerWeek ?? 56),
        allowedStates,
      });

      setSelectedStateIds(getStateIds(allowedStates));

      toast.success('Age settings reset successfully.');
    } catch (err) {
      console.error('Failed to reset age settings:', err);

      toast.error(
        err instanceof Error
          ? err.message
          : 'Unable to reset age settings.'
      );
    } finally {
      setResetting(false);
    }
  };

  const inputStyle: React.CSSProperties = {
    width: '100%',
    padding: '13px 15px',
    border: '1px solid #d7e0e8',
    borderRadius: '10px',
    fontSize: '15px',
    outline: 'none',
    boxSizing: 'border-box',
    background: '#fff',
    color: '#14344A',
  };

  const labelStyle: React.CSSProperties = {
    display: 'block',
    marginBottom: '8px',
    fontSize: '14px',
    fontWeight: 600,
    color: '#263e50',
  };

  return (
    <div
      style={{
        marginLeft: '260px',
        marginTop: '70px',
        padding: '30px',
        minHeight: 'calc(100vh - 70px)',
        background: '#f4f7fb',
        boxSizing: 'border-box',
      }}
    >
      <div style={{ margin: '0 auto' }}>

        {/* Navigation Buttons */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            textAlign: 'center',
            gap: '8px',
            justifyContent: 'center',
            marginBottom: '20px',
            flexWrap: 'wrap',
          }}
        >
          {[
            { label: 'Categories Activation', path: '/caregiver-services' },
            { label: 'License Management', path: '/licenses' },
            { label: 'State Miles Management', path: '/milesmanage' },
            { label: 'Set Regulated Categories', path: '/setregulated-categories' },
            { label: 'Set Transportation Distance', path: '/settransportation-distance' },
            { label: 'Manage Status Templates', path: '/statustemplates' },
            { label: 'Video Management', path: '/videomanagement' },
          ].map(item => (
            <button
              key={item.path}
              onClick={() => navigate(item.path)}
              style={{
                background: 'linear-gradient(135deg, #14344A, #163A5F)',
                color: '#fff',
                border: 'none',
                padding: '14px 20px',
                borderRadius: '8px',
                fontSize: '14px',
                fontWeight: 600,
                cursor: 'pointer',
                boxShadow: '0 4px 10px rgba(20, 52, 74, 0.2)',
              }}
            >
              {item.label}
            </button>
          ))}
        </div>

        {/* Age Configuration Card */}
        <div
          style={{
            background: '#fff',
            borderRadius: '18px',
            padding: '28px',
            boxShadow: '0 8px 30px rgba(20, 52, 74, 0.07)',
            border: '1px solid #e8eef3',
          }}
        >
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '12px',
              marginBottom: '25px',
            }}
          >
            <div
              style={{
                width: '46px',
                height: '46px',
                borderRadius: '12px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                background: 'linear-gradient(135deg, #14344A, #3185b5)',
                color: '#fff',
                fontSize: '20px',
              }}
            >
              <FaShieldAlt />
            </div>

            <div>
              <h3 style={{
                margin: 0,
                color: '#14344A',
                fontSize: '19px',
                fontWeight: 700,
              }}>
                Admin Configuration
              </h3>

              <p style={{
                margin: '5px 0 0',
                color: '#82909c',
                fontSize: '13px',
              }}>
                Set Minimum Age Requirements and Care Hour Limits and Configure Allowed States for SeniorAmerica.
              </p>
            </div>
          </div>

          {loading ? (
            <div style={{
              padding: '35px 0',
              textAlign: 'center',
              color: '#607789',
            }}>
              Loading age settings...
            </div>
          ) : (
            <>
              {/* Age Fields */}
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
                  gap: '22px',
                }}
              >
                <div>
                  <label style={labelStyle}>
                    Registration Minimum Age
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={120}
                    value={settings.registrationMinAge}
                    onChange={e =>
                      handleChange('registrationMinAge', e.target.value)
                    }
                    style={inputStyle}
                  />
                  <small style={{
                    color: '#83919c',
                    display: 'block',
                    marginTop: '7px',
                  }}>
                    Minimum Age Required For Registration
                  </small>
                </div>

                <div>
                  <label style={labelStyle}>
                    Requestor Booking Minimum Age
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={120}
                    value={settings.requestorBookingMinAge}
                    onChange={e =>
                      handleChange('requestorBookingMinAge', e.target.value)
                    }
                    style={inputStyle}
                  />
                  <small style={{
                    color: '#83919c',
                    display: 'block',
                    marginTop: '7px',
                  }}>
                    Minimum Age Required To Book A Service
                  </small>
                </div>

                <div>
                  <label style={labelStyle}>
                    Self Care Minimum Age
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={120}
                    value={settings.selfCareMinAge}
                    onChange={e =>
                      handleChange('selfCareMinAge', e.target.value)
                    }
                    style={inputStyle}
                  />
                  <small style={{
                    color: '#83919c',
                    display: 'block',
                    marginTop: '7px',
                  }}>
                    Minimum Age Required For Self-Care Eligibility
                  </small>
                </div>

                <div>
                  <label style={labelStyle}>
                    Maximum Care Hours Per Week
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={168}
                    value={settings.maxCareHoursPerWeek}
                    onChange={e =>
                      handleChange('maxCareHoursPerWeek', e.target.value)
                    }
                    style={inputStyle}
                  />
                  <small style={{
                    color: '#83919c',
                    display: 'block',
                    marginTop: '7px',
                  }}>
                    Maximum Allowed Care Hours Between CS and CG Per Week
                  </small>
                </div>
              </div>

              {/* Allowed States */}
              <div
                style={{
                  marginTop: '30px',
                  paddingTop: '25px',
                  borderTop: '1px solid #edf1f4',
                }}
              >
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    flexWrap: 'wrap',
                    gap: '12px',
                    marginBottom: '16px',
                  }}
                >
                  <div>
                    <h4 style={{
                      margin: 0,
                      color: '#14344A',
                      fontSize: '16px',
                      fontWeight: 700,
                    }}>
                      Allowed States
                    </h4>

                    <p style={{
                      margin: '5px 0 0',
                      color: '#83919c',
                      fontSize: '13px',
                    }}>
                      Select states available across SeniorAmerica.
                    </p>
                  </div>

                  <div style={{
                    background: '#eaf2f8',
                    color: '#14344A',
                    padding: '8px 14px',
                    borderRadius: '8px',
                    fontSize: '13px',
                    fontWeight: 600,
                  }}>
                    {selectedStateIds.length} States Selected
                  </div>
                </div>

                {/* Search and Select All */}
                <div style={{
                  display: 'flex',
                  gap: '12px',
                  flexWrap: 'wrap',
                  marginBottom: '15px',
                }}>
                  <input
                    type="text"
                    placeholder="Search state by name or code..."
                    value={stateSearch}
                    onChange={e => setStateSearch(e.target.value)}
                    style={{
                      ...inputStyle,
                      flex: 1,
                      minWidth: '200px',
                    }}
                  />

                  <button
                    type="button"
                    onClick={handleSelectAllStates}
                    disabled={statesLoading || filteredStates.length === 0}
                    style={{
                      padding: '12px 18px',
                      border: '1px solid #d7e0e8',
                      borderRadius: '10px',
                      background: '#fff',
                      color: '#14344A',
                      fontWeight: 600,
                      cursor: 'pointer',
                    }}
                  >
                    {allFilteredSelected ? 'Deselect All' : 'Select All'}
                  </button>
                </div>

                {/* State Checkboxes */}
                <div style={{
                  border: '1px solid #e4ebf1',
                  borderRadius: '12px',
                  padding: '15px',
                  maxHeight: '320px',
                  overflowY: 'auto',
                  background: '#fbfcfe',
                }}>
                  {statesLoading ? (
                    <p style={{
                      textAlign: 'center',
                      color: '#607789',
                    }}>
                      Loading states...
                    </p>
                  ) : states.length === 0 ? (
                    <p style={{
                      textAlign: 'center',
                      color: '#83919c',
                    }}>
                      No states available.
                    </p>
                  ) : filteredStates.length === 0 ? (
                    <p style={{
                      textAlign: 'center',
                      color: '#83919c',
                    }}>
                      No matching states found.
                    </p>
                  ) : (
                    <div style={{
                      display: 'grid',
                      gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))',
                      gap: '10px',
                    }}>
                      {filteredStates.map(state => {
                        const isSelected = selectedStateIds.includes(state._id);

                        return (
                          <label
                            key={state._id}
                            style={{
                              display: 'flex',
                              alignItems: 'center',
                              gap: '10px',
                              padding: '11px 12px',
                              border: isSelected
                                ? '1px solid #3185b5'
                                : '1px solid #e4ebf1',
                              borderRadius: '9px',
                              background: isSelected ? '#edf6fc' : '#fff',
                              cursor: 'pointer',
                            }}
                          >
                            <input
                              type="checkbox"
                              checked={isSelected}
                              onChange={() => handleStateToggle(state._id)}
                              style={{
                                width: '16px',
                                height: '16px',
                                accentColor: '#163A5F',
                                cursor: 'pointer',
                              }}
                            />

                            <span style={{
                              fontSize: '14px',
                              fontWeight: isSelected ? 600 : 500,
                              color: '#263e50',
                            }}>
                              {state.name}

                              {state.code && (
                                <span style={{
                                  marginLeft: '6px',
                                  color: '#83919c',
                                  fontSize: '12px',
                                }}>
                                  ({state.code})
                                </span>
                              )}
                            </span>
                          </label>
                        );
                      })}
                    </div>
                  )}
                </div>

                <small style={{
                  display: 'block',
                  color: '#83919c',
                  marginTop: '10px',
                  lineHeight: 1.5,
                }}>
                  Only selected states will be configured as allowed states.
                  Click Save Settings to save your selection.
                </small>
              </div>

              {message && (
                <div
                  role="status"
                  style={{
                    marginTop: '22px',
                    padding: '12px 15px',
                    borderRadius: '9px',
                    background: '#eaf8ef',
                    color: '#247443',
                    fontSize: '14px',
                  }}
                >
                  {message}
                </div>
              )}

              {error && (
                <div
                  role="alert"
                  style={{
                    marginTop: '22px',
                    padding: '12px 15px',
                    borderRadius: '9px',
                    background: '#fff0f0',
                    color: '#bd3030',
                    fontSize: '14px',
                  }}
                >
                  {error}
                </div>
              )}

              {/* Save and Reset */}
              <div style={{
                display: 'flex',
                flexWrap: 'wrap',
                gap: '12px',
                marginTop: '28px',
                paddingTop: '22px',
                borderTop: '1px solid #edf1f4',
              }}>
                <button
                  type="button"
                  onClick={handleSave}
                  disabled={saving || resetting}
                  style={{
                    border: 'none',
                    borderRadius: '10px',
                    padding: '12px 25px',
                    background: 'linear-gradient(100deg, #14344A, #287eac)',
                    color: '#fff',
                    fontSize: '14px',
                    fontWeight: 600,
                    cursor: saving || resetting ? 'not-allowed' : 'pointer',
                    opacity: saving || resetting ? 0.65 : 1,
                  }}
                >
                  {saving ? 'Saving...' : 'Save Settings'}
                </button>

                <button
                  type="button"
                  onClick={handleReset}
                  disabled={saving || resetting}
                  style={{
                    border: '1px solid #d5dfe7',
                    borderRadius: '10px',
                    padding: '12px 22px',
                    background: '#fff',
                    color: '#38566b',
                    fontSize: '14px',
                    fontWeight: 600,
                    cursor: saving || resetting ? 'not-allowed' : 'pointer',
                    opacity: saving || resetting ? 0.65 : 1,
                  }}
                >
                  {resetting ? 'Resetting...' : 'Reset To Default'}
                </button>
              </div>
            </>
          )}
        </div>

        {/* Information */}
        <div style={{
          display: 'flex',
          alignItems: 'flex-start',
          gap: '12px',
          marginTop: '20px',
          padding: '16px 18px',
          borderRadius: '12px',
          background: '#eaf2f8',
          color: '#426176',
          fontSize: '13px',
          lineHeight: 1.6,
        }}>
          <FaLock style={{ marginTop: '3px', flexShrink: 0 }} />

          <span>
            These settings control age validation, maximum weekly care
            hours, and allowed states configuration. State restrictions
            will apply to registration and booking once enforced by
            the corresponding backend validation APIs.
          </span>
        </div>
      </div>
    </div>
  );
};

export default Adminconfigscreen;
