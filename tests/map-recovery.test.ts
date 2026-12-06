import {it,expect,vi} from 'vitest';
import {createRecovery} from '../src/features/map/recovery';
it('keeps failures visible until data succeeds and the map settles',()=>{
 const error=vi.fn(),recovered=vi.fn(),r=createRecovery(error,recovered);
 r.error();r.idle();expect(recovered).not.toHaveBeenCalled();
 r.data();expect(recovered).not.toHaveBeenCalled();
 r.idle();expect(recovered).toHaveBeenCalledTimes(1);
 r.idle();expect(recovered).toHaveBeenCalledTimes(1);
});
it('does not mistake data followed by another failure for recovery',()=>{
 const recovered=vi.fn(),r=createRecovery(vi.fn(),recovered);
 r.error();r.data();r.error();r.idle();expect(recovered).not.toHaveBeenCalled();
 r.data();r.idle();expect(recovered).toHaveBeenCalledOnce();
});
