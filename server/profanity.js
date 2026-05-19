const Filter = require('bad-words');

const filter = new Filter();

// Add any extra words to block if needed
// filter.addWords('word1', 'word2');

/**
 * Returns true if the message contains profanity.
 */
function hasProfanity(text) {
  try {
    return filter.isProfane(text);
  } catch {
    return false;
  }
}

/**
 * Cleans profanity from a message, replacing bad words with asterisks.
 */
function cleanMessage(text) {
  try {
    return filter.clean(text);
  } catch {
    return text;
  }
}

module.exports = { hasProfanity, cleanMessage };
