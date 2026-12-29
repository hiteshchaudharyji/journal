package net.hiteshchoudhary.journal.app.repo;

import net.hiteshchoudhary.journal.app.entity.JournalEntry;
import org.springframework.data.mongodb.repository.MongoRepository;

public interface JournalEntryRepository extends MongoRepository<JournalEntry, String> {
}
