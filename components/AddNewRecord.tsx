'use client';
import {useRef,useState} from 'react';
import addSleepRecord from '@/app/actions/addSleepRecord';

const AddRecord=()=>{
  const formRef=useRef<HTMLFormElement>(null);
  const [amount,setAmount]=useState(6);
  const [alertMessage,setAlertMessage]=useState<string|null>(null);
  const [alertType,setAlertType]=useState<'success'|'error'|null>(null);
  const [isLoading,setIsLoading]=useState(false);
  const [sleepQuality,setSleepQuality]=useState(''); 
  const [caffeineIntake, setCaffeineIntake] = useState(0);
  const [exerciseDuration, setExerciseDuration] = useState(0);
  const [stressLevel, setStressLevel] = useState(5);
  const [screenTime, setScreenTime] = useState(0);
  const [alcoholIntake, setAlcoholIntake] = useState(0);
  const [roomTemp, setRoomTemp] = useState(20);
  const [mealTiming, setMealTiming] = useState(3);
  const [qualityRating, setQualityRating] = useState(5);

  const clientAction=async(formData:FormData)=>{
    setIsLoading(true);
    setAlertMessage(null);
    
    formData.set('amount',amount.toString());
    formData.set('sleepQuality', sleepQuality);
    formData.set('caffeineIntake', caffeineIntake.toString());
    formData.set('exerciseDuration', exerciseDuration.toString());
    formData.set('stressLevel', stressLevel.toString());
    formData.set('screenTime', screenTime.toString());
    formData.set('alcoholIntake', alcoholIntake.toString());
    formData.set('roomTemp', roomTemp.toString());
    formData.set('mealTiming', mealTiming.toString());
    formData.set('qualityRating', qualityRating.toString());

    const {error}=await addSleepRecord(formData);

    if(error){
      setAlertType('error');
      setAlertMessage(error);
    }else{
      setAlertType('success');
      setAlertMessage('Sleep record added successfully!');
      formRef.current?.reset();
      setAmount(6);
      setSleepQuality('');
      setCaffeineIntake(0);
      setExerciseDuration(0);
      setStressLevel(5);
      setScreenTime(0);
      setAlcoholIntake(0);
      setRoomTemp(20);
      setMealTiming(3);
      setQualityRating(5);
    }
    setIsLoading(false);
  }
  return (
    <div className='bg-gray-100 flex items-center justify-center'>
      <div className='bg-white shadow-lg rounded-lg p-8 w-full'>
        <h3 className='text-2xl font-bold text-center mb-6 bg-gradient-to-r from-purple-500 via-pink-500 to-red-500 bg-clip-text text-transparent'>
          Track Your Sleep
        </h3>
        <form
          ref={formRef}
          onSubmit={(e) => {
            e.preventDefault();
            const formData = new FormData(formRef.current!);
            clientAction(formData);
          }}
          className='space-y-6'
        >
          {/* Sleep Quality and Sleep Date */}
          <div className='flex flex-col md:flex-row md:space-x-4'>
            {/* Sleep Quality */}
            <div className='flex-1'>
              <label
                htmlFor='text'
                className='block text-sm font-medium text-gray-700 mb-2'
              >
                Sleep Quality
              </label>
              <select
                id='text'
                name='text'
                value={sleepQuality}
                onChange={(e) => setSleepQuality(e.target.value)}
                className='block w-full border border-gray-300 rounded-md shadow-sm focus:ring-purple-500 focus:border-purple-500 px-4 py-2'
                required
              >
                <option value='' disabled>
                  Sleep quality...
                </option>
                <option value='Refreshed'>🌞 Refreshed</option>
                <option value='Tired'>😴 Tired</option>
                <option value='Neutral'>😐 Neutral</option>
                <option value='Exhausted'>😫 Exhausted</option>
                <option value='Energetic'>⚡ Energetic</option>
              </select>
            </div>

            {/* Sleep Date */}
            <div className='flex-1'>
              <label
                htmlFor='date'
                className='block text-sm font-medium text-gray-700 mb-2'
              >
                Sleep Date
              </label>
              <input
                type='date'
                name='date'
                id='date'
                className='block w-full border border-gray-300 rounded-md shadow-sm focus:ring-purple-500 focus:border-purple-500 px-4 py-2'
                placeholder='Select a date'
                required
                onFocus={(e) => e.target.showPicker()} 
              />
            </div>
          </div>

          {/* Hours Slept */}
          <div>
            <label
              htmlFor='amount'
              className='block text-sm font-medium text-gray-700 mb-2'
            >
              Hours Slept
              <br />
              <span className='text-xs text-gray-500'>
                (Select between 0 and 12 in steps of 0.5)
              </span>
            </label>
            <input
              type='range'
              name='amount'
              id='amount'
              min='0'
              max='12'
              step='0.5'
              value={amount}
              onChange={(e) => setAmount(parseFloat(e.target.value))}
              className='w-full cursor-pointer'
            />
            <div className='text-center text-gray-700 mt-2'>{amount} hours</div>
          </div>

          {/* Sleep Factors - Grid Layout */}
          <div className='border-t pt-6'>
            <h4 className='text-lg font-semibold text-gray-800 mb-4'>Sleep Factors</h4>
            <div className='grid grid-cols-1 md:grid-cols-2 gap-4'>
              
              {/* Caffeine Intake */}
              <div>
                <label htmlFor='caffeineIntake' className='block text-sm font-medium text-gray-700 mb-2'>
                  ☕ Caffeine Intake (0-10)
                </label>
                <input
                  type='range'
                  id='caffeineIntake'
                  min='0'
                  max='10'
                  step='1'
                  value={caffeineIntake}
                  onChange={(e) => setCaffeineIntake(parseInt(e.target.value))}
                  className='w-full cursor-pointer'
                />
                <div className='text-center text-sm text-gray-600'>{caffeineIntake}</div>
              </div>

              {/* Exercise Duration */}
              <div>
                <label htmlFor='exerciseDuration' className='block text-sm font-medium text-gray-700 mb-2'>
                  🏃 Exercise (minutes)
                </label>
                <input
                  type='range'
                  id='exerciseDuration'
                  min='0'
                  max='120'
                  step='5'
                  value={exerciseDuration}
                  onChange={(e) => setExerciseDuration(parseInt(e.target.value))}
                  className='w-full cursor-pointer'
                />
                <div className='text-center text-sm text-gray-600'>{exerciseDuration} min</div>
              </div>

              {/* Stress Level */}
              <div>
                <label htmlFor='stressLevel' className='block text-sm font-medium text-gray-700 mb-2'>
                  😰 Stress Level (1-10)
                </label>
                <input
                  type='range'
                  id='stressLevel'
                  min='1'
                  max='10'
                  step='1'
                  value={stressLevel}
                  onChange={(e) => setStressLevel(parseInt(e.target.value))}
                  className='w-full cursor-pointer'
                />
                <div className='text-center text-sm text-gray-600'>{stressLevel}</div>
              </div>

              {/* Screen Time */}
              <div>
                <label htmlFor='screenTime' className='block text-sm font-medium text-gray-700 mb-2'>
                  📱 Screen Time Before Bed (min)
                </label>
                <input
                  type='range'
                  id='screenTime'
                  min='0'
                  max='180'
                  step='5'
                  value={screenTime}
                  onChange={(e) => setScreenTime(parseInt(e.target.value))}
                  className='w-full cursor-pointer'
                />
                <div className='text-center text-sm text-gray-600'>{screenTime} min</div>
              </div>

              {/* Alcohol Intake */}
              <div>
                <label htmlFor='alcoholIntake' className='block text-sm font-medium text-gray-700 mb-2'>
                  🍷 Alcohol Intake (0-10)
                </label>
                <input
                  type='range'
                  id='alcoholIntake'
                  min='0'
                  max='10'
                  step='1'
                  value={alcoholIntake}
                  onChange={(e) => setAlcoholIntake(parseInt(e.target.value))}
                  className='w-full cursor-pointer'
                />
                <div className='text-center text-sm text-gray-600'>{alcoholIntake}</div>
              </div>

              {/* Room Temperature */}
              <div>
                <label htmlFor='roomTemp' className='block text-sm font-medium text-gray-700 mb-2'>
                  🌡️ Room Temperature (°C)
                </label>
                <input
                  type='range'
                  id='roomTemp'
                  min='15'
                  max='25'
                  step='1'
                  value={roomTemp}
                  onChange={(e) => setRoomTemp(parseInt(e.target.value))}
                  className='w-full cursor-pointer'
                />
                <div className='text-center text-sm text-gray-600'>{roomTemp}°C</div>
              </div>

              {/* Meal Timing */}
              <div>
                <label htmlFor='mealTiming' className='block text-sm font-medium text-gray-700 mb-2'>
                  🍽️ Last Meal (hours before bed)
                </label>
                <input
                  type='range'
                  id='mealTiming'
                  min='0'
                  max='10'
                  step='0.5'
                  value={mealTiming}
                  onChange={(e) => setMealTiming(parseFloat(e.target.value))}
                  className='w-full cursor-pointer'
                />
                <div className='text-center text-sm text-gray-600'>{mealTiming} hrs</div>
              </div>

              {/* Sleep Quality Rating */}
              <div>
                <label htmlFor='qualityRating' className='block text-sm font-medium text-gray-700 mb-2'>
                  ⭐ Sleep Quality Rating (1-10)
                </label>
                <input
                  type='range'
                  id='qualityRating'
                  min='1'
                  max='10'
                  step='1'
                  value={qualityRating}
                  onChange={(e) => setQualityRating(parseInt(e.target.value))}
                  className='w-full cursor-pointer'
                />
                <div className='text-center text-sm text-gray-600'>{qualityRating}</div>
              </div>
            </div>
          </div>

          {/* Submit Button */}
          <button
            type='submit'
            className='w-full bg-gradient-to-r from-purple-500 via-pink-500 to-red-500 hover:from-purple-600 hover:via-pink-600 hover:to-red-600 text-white px-4 py-2 rounded-md font-medium shadow-md transition flex items-center justify-center cursor-pointer'
            disabled={isLoading} // Disable button while loading
          >
            {isLoading ? (
              <svg
                className='animate-spin h-5 w-5 text-white'
                xmlns='http://www.w3.org/2000/svg'
                fill='none'
                viewBox='0 0 24 24'
              >
                <circle
                  className='opacity-25'
                  cx='12'
                  cy='12'
                  r='10'
                  stroke='currentColor'
                  strokeWidth='4'
                ></circle>
                <path
                  className='opacity-75'
                  fill='currentColor'
                  d='M4 12a8 8 0 018-8v4a4 4 0 00-4 4H4z'
                ></path>
              </svg>
            ) : (
              'Add Sleep Record'
            )}
          </button>
        </form>

        {/* Alert Message */}
        {alertMessage && (
          <div
            className={`mt-4 p-3 rounded-md text-sm ${
              alertType === 'success'
                ? 'bg-green-100 text-green-800 border border-green-300'
                : 'bg-red-100 text-red-800 border border-red-300'
            }`}
          >
            {alertMessage}
          </div>
        )}
      </div>
    </div>
  );
}
export default AddRecord;